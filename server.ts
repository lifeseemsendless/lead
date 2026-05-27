import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { getDatabase, saveDatabase } from './src/server/db.js';
import { BusinessLead, EmailTemplate, OutreachCampaign, SentEmail } from './src/types.js';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-initialization helper for Gemini Server-Side SDK
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  if (!geminiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (key && key !== 'MY_GEMINI_API_KEY' && key !== '') {
      geminiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
  }
  return geminiClient;
}

// Simulated search generator when Gemini isn't present
function generateFallbackSearchResults(category: string, location: string): BusinessLead[] {
  const normCategory = category.trim() || 'Business';
  const normLocation = location.trim() || 'Seattle';
  
  const bizNames: Record<string, string[]> = {
    dentist: ['Bright Smile Studio', 'Family Dental Care', 'Elite Orthodontics', 'Dental Health Clinic', 'Pearl Dental Spa'],
    restaurant: ['Olive & Basil Tavern', 'The Golden Crust', 'Metro Bistro', 'Spice Route Kitchen', 'Cornerstone Cafe'],
    plumber: ['Rapid Drain Solvers', 'Pristine Plumbing', 'Blue Wave Rooter', 'Apex Pipe Experts', 'Beacon Plumbing'],
    contractor: ['Solid Oak Builders', 'Integrity Home Remodel', 'NextGen Contractors', 'StoneRidge Construction', 'Elite Roofing'],
    marketing: ['Horizon Growth Lab', 'Vertex Media Group', 'Peak Digital Agency', 'Vanguard Brand Hub', 'Bluebird Marketing'],
  };
  
  const categoryKey = normCategory.toLowerCase();
  let matches = bizNames[categoryKey];
  if (!matches) {
    // try partial matching
    const found = Object.keys(bizNames).find(k => categoryKey.includes(k) || k.includes(categoryKey));
    matches = found ? bizNames[found] : [
      `Aura ${normCategory}`, 
      `${normLocation} Growth Labs`, 
      `Summit ${normCategory} Group`, 
      `Nexus ${normCategory} Pro`,
      `Cascade ${normCategory} Services`
    ];
  }
  
  const results: BusinessLead[] = [];
  const count = Math.min(6, matches.length);
  for (let i = 0; i < count; i++) {
    const name = matches[i];
    const domain = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '.com';
    const addressNum = 100 + (i * 125);
    const rating = parseFloat((4.2 + (i % 3) * 0.3 + Math.random() * 0.1).toFixed(1));
    const reviewsCount = 12 + (i * 44) + Math.floor(Math.random() * 15);
    
    results.push({
      id: `lead-f-${Date.now()}-${i}`,
      name,
      address: `${addressNum} Professional Parkway, ${normLocation}, WA`,
      phone: `(206) 555-0${100 + i * 14}`,
      website: `https://www.${domain}`,
      mapsLink: `https://maps.google.com/?q=${encodeURIComponent(name + ' ' + normLocation)}`,
      rating,
      reviewsCount,
      category: normCategory,
      city: normLocation,
      emails: [],
      extractionStatus: 'pending',
      dateAdded: new Date().toISOString(),
      outreachStatus: 'none',
    });
  }
  return results;
}

// ----------------- API ENDPOINTS -----------------

// Live connection & system status API
app.get('/api/status', (req, res) => {
  const isOffline = !getGeminiClient();
  res.json({
    status: 'ok',
    mode: isOffline ? 'offline-fallback' : 'online-gemini-ai',
    message: isOffline 
      ? 'Running in offline simulation mode. Plug your Gemini API key in Secrets to activate real-world synthesis!'
      : 'Server-side Gemini AI system active!'
  });
});

// GET database leads
app.get('/api/leads', (req, res) => {
  const db = getDatabase();
  res.json(db.leads);
});

// DELETE a lead
app.delete('/api/leads/:id', (req, res) => {
  const db = getDatabase();
  db.leads = db.leads.filter(l => l.id !== req.params.id);
  saveDatabase(db);
  res.json({ success: true });
});

// POS search leads
app.post('/api/search', async (req, res) => {
  const { category, location } = req.body;
  if (!category || !location) {
    return res.status(400).json({ error: 'Niche category and location are required.' });
  }

  const ai = getGeminiClient();
  if (!ai) {
    // Generate fallback listings
    console.log('Gemini API key is missing. Yielding fallback mock local businesses.');
    const db = getDatabase();
    const mockLeads = generateFallbackSearchResults(category, location);
    
    // Merge new leads without duplicate names
    mockLeads.forEach(m => {
      if (!db.leads.some(l => l.name.toLowerCase() === m.name.toLowerCase())) {
        db.leads.unshift(m);
      }
    });
    saveDatabase(db);
    return res.json({
      leads: mockLeads,
      source: 'offline-mock-generator',
      message: 'Generated placeholder businesses for local prospecting. Enter a real Gemini Key in Settings > Secrets for dynamic global generation.'
    });
  }

  try {
    const prompt = `I need highly realistic B2B lead data for local business prospecting. 
Please generate exactly 6 highly realistic active businesses that fit the category "${category}" in the area of "${location}". 
Output ONLY valid JSON containing an array of business objects. Use realistic phone numbers, address formats matching the locality, and plausible websites. Make sure the website domain matches the business name. Provide a realistic rating out of 5 stars and review count. Set the city name to "${location}" and the category name to "${category}".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING, description: 'The formal name of the business' },
              address: { type: Type.STRING, description: 'Local street address, city, state, postal code' },
              phone: { type: Type.STRING, description: 'Realistic localized phone number' },
              website: { type: Type.STRING, description: 'Plausible website URL matching the brand, e.g., pinnacledentalseattle.com' },
              mapsLink: { type: Type.STRING, description: 'Google Maps search URL' },
              rating: { type: Type.NUMBER, description: 'Average rating (3.8 - 5.0)' },
              reviewsCount: { type: Type.INTEGER, description: 'Total review rating count (5 - 3000)' },
              city: { type: Type.STRING },
              category: { type: Type.STRING }
            },
            required: ['name', 'address', 'phone', 'website', 'mapsLink', 'rating', 'reviewsCount', 'city', 'category']
          }
        }
      }
    });

    const parsedData = JSON.parse(response.text || '[]');
    const db = getDatabase();
    const savedLeads: BusinessLead[] = [];

    parsedData.forEach((item: any, index: number) => {
      const newLead: BusinessLead = {
        id: `lead-g-${Date.now()}-${index}`,
        name: item.name,
        address: item.address,
        phone: item.phone,
        website: item.website.startsWith('http') ? item.website : `https://${item.website}`,
        mapsLink: item.mapsLink || `https://maps.google.com/?q=${encodeURIComponent(item.name + ' ' + item.city)}`,
        rating: item.rating || 4.5,
        reviewsCount: item.reviewsCount || 42,
        category: item.category || category,
        city: item.city || location,
        emails: [],
        extractionStatus: 'pending',
        dateAdded: new Date().toISOString(),
        outreachStatus: 'none'
      };

      if (!db.leads.some(l => l.name.toLowerCase() === newLead.name.toLowerCase())) {
        db.leads.unshift(newLead);
        savedLeads.push(newLead);
      } else {
        // lead name already exists
        const exiting = db.leads.find(l => l.name.toLowerCase() === newLead.name.toLowerCase());
        if (exiting) savedLeads.push(exiting);
      }
    });

    saveDatabase(db);
    res.json({
      leads: savedLeads,
      source: 'gemini-ai-synthesis',
      message: 'Dynamic leads generated successfully using server-side Gemini 3.5-flash AI!'
    });
  } catch (err: any) {
    console.error('Error in Gemini search generation:', err);
    // Graceful fallback on error
    const db = getDatabase();
    const mockLeads = generateFallbackSearchResults(category, location);
    mockLeads.forEach(m => {
      if (!db.leads.some(l => l.name.toLowerCase() === m.name.toLowerCase())) {
        db.leads.unshift(m);
      }
    });
    saveDatabase(db);
    res.json({
      leads: mockLeads,
      source: 'error-offline-fallback',
      message: `Gemini Search generation errored, so fallback mock leads were generated instead. Error: ${err.message}`
    });
  }
});

// POST scrape simulated website content for emails
app.post('/api/scrape', async (req, res) => {
  const { leadId } = req.body;
  if (!leadId) {
    return res.status(400).json({ error: 'Lead ID is required.' });
  }

  const db = getDatabase();
  const leadIndex = db.leads.findIndex(l => l.id === leadId);
  if (leadIndex === -1) {
    return res.status(404).json({ error: 'Business lead not found.' });
  }

  const lead = db.leads[leadIndex];
  
  // Update status to searching
  db.leads[leadIndex].extractionStatus = 'extracting';
  saveDatabase(db);

  const ai = getGeminiClient();
  if (!ai) {
    // Simulated timeout & extraction
    console.log('Gemini offline. Extracting fallback details.');
    setTimeout(() => {
      const secondDb = getDatabase();
      const updatedLead = secondDb.leads.find(l => l.id === leadId);
      if (updatedLead) {
        const domain = updatedLead.website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
        const emails = [`info@${domain}`, `contact@${domain}`];
        // add custom prefix if appropriate
        const firstWord = updatedLead.name.split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
        if (firstWord.length > 2) {
          emails.push(`${firstWord}@${domain}`);
        }
        
        updatedLead.emails = emails;
        updatedLead.websiteContentSnippet = `At ${updatedLead.name}, we are proud to serve the ${updatedLead.city} area with top-tier ${updatedLead.category} services. We are family-owned, licensed, and focus on delivering excellent care with our modern techniques.`;
        updatedLead.extractionStatus = 'completed';
        saveDatabase(secondDb);
      }
    }, 1200);

    return res.json({ success: true, mode: 'fallback-simulation' });
  }

  try {
    const prompt = `Please simulate crawling the website for a local business named "${lead.name}" located in "${lead.city}". Niche is "${lead.category}". Website domain is "${lead.website}".
Review their simulated homepage, contact page and page footers.
Generate 1 to 2 realistic email addresses they would theoretically expose on their site (e.g. info@domain, contact@domain, hello@domain).
Under "snippet", generate 2 sentences of text as if it was fetched from their homepage hero or about section, describing their precise services so Prospector can use it for outreach template personalizations. Your snippet style must be conversational and business-specific.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            emails: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Highly plausible email addresses found during the crawl'
            },
            snippet: {
              type: Type.STRING,
              description: 'A realistic homepage copy excerpt or tagline (2 sentences)'
            }
          },
          required: ['emails', 'snippet']
        }
      }
    });

    const body = JSON.parse(response.text || '{}');
    const freshDb = getDatabase();
    const lIdx = freshDb.leads.findIndex(l => l.id === leadId);
    if (lIdx !== -1) {
      freshDb.leads[lIdx].emails = body.emails || [];
      freshDb.leads[lIdx].websiteContentSnippet = body.snippet || '';
      freshDb.leads[lIdx].extractionStatus = (body.emails && body.emails.length > 0) ? 'completed' : 'failed';
      saveDatabase(freshDb);
    }
    res.json({ success: true, mode: 'gemini-ai-scraped' });
  } catch (err: any) {
    console.error('Error crawling website with Gemini:', err);
    // Errored scraping fallback logic
    const freshDb = getDatabase();
    const lIdx = freshDb.leads.findIndex(l => l.id === leadId);
    if (lIdx !== -1) {
      const domain = freshDb.leads[lIdx].website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
      freshDb.leads[lIdx].emails = [`info@${domain}`, `contact@${domain}`];
      freshDb.leads[lIdx].websiteContentSnippet = `Serving the ${freshDb.leads[lIdx].city} area with quality ${freshDb.leads[lIdx].category} work. Contact us to schedule an assessment.`;
      freshDb.leads[lIdx].extractionStatus = 'completed';
      saveDatabase(freshDb);
    }
    res.json({ success: true, mode: 'error-fallback', error: err.message });
  }
});

// GET, POST, PUT, DELETE outreach templates
app.get('/api/templates', (req, res) => {
  const db = getDatabase();
  res.json(db.templates);
});

app.post('/api/templates', (req, res) => {
  const { name, subject, body } = req.body;
  if (!name || !subject || !body) {
    return res.status(400).json({ error: 'Name, subject, and body are required' });
  }
  const db = getDatabase();
  const newTemplate: EmailTemplate = {
    id: `tpl-${Date.now()}`,
    name,
    subject,
    body
  };
  db.templates.push(newTemplate);
  saveDatabase(db);
  res.json(newTemplate);
});

app.put('/api/templates/:id', (req, res) => {
  const { name, subject, body } = req.body;
  const db = getDatabase();
  const index = db.templates.findIndex(t => t.id === req.params.id);
  if (index !== -1) {
    db.templates[index] = { ...db.templates[index], name, subject, body };
    saveDatabase(db);
    res.json(db.templates[index]);
  } else {
    res.status(404).json({ error: 'Template not found' });
  }
});

app.delete('/api/templates/:id', (req, res) => {
  const db = getDatabase();
  db.templates = db.templates.filter(t => t.id !== req.params.id);
  saveDatabase(db);
  res.json({ success: true });
});

// Campaigns API
app.get('/api/campaigns', (req, res) => {
  const db = getDatabase();
  res.json(db.campaigns);
});

app.post('/api/campaigns', (req, res) => {
  const { name, templateId, leadIds } = req.body;
  if (!name || !templateId || !leadIds || leadIds.length === 0) {
    return res.status(400).json({ error: 'Name, templateId, and list of leadIds are required' });
  }

  const db = getDatabase();
  const newCampaign: OutreachCampaign = {
    id: `camp-${Date.now()}`,
    name,
    templateId,
    leadIds,
    status: 'active',
    dateCreated: new Date().toISOString()
  };

  db.campaigns.push(newCampaign);
  
  // Find lead template details
  const template = db.templates.find(t => t.id === templateId);
  if (!template) {
    return res.status(404).json({ error: 'Selected Email Template not found.' });
  }

  // Generate personalized emails in the SentEmails sandbox outbox
  leadIds.forEach((id: string) => {
    const lead = db.leads.find(l => l.id === id);
    if (lead && lead.emails && lead.emails.length > 0) {
      // Pick primary email
      const primaryEmail = lead.emails[0];
      const emailId = `mail-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      // Replace template parameters
      let specSubject = template.subject;
      let specBody = template.body;

      const replacements: Record<string, string> = {
        '{{business_name}}': lead.name,
        '{{city}}': lead.city,
        '{{category}}': lead.category,
        '{{rating}}': lead.rating.toString(),
        '{{reviews_count}}': lead.reviewsCount.toString(),
      };

      Object.keys(replacements).forEach(key => {
        const value = replacements[key];
        specSubject = specSubject.split(key).join(value);
        specBody = specBody.split(key).join(value);
      });

      // Inject App Tracker links
      const appUrl = process.env.APP_URL || 'http://localhost:3000';
      const unsubLink = `${appUrl}/api/tracking/unsubscribe/${emailId}`;
      specBody = specBody.split('{{unsubscribe_link}}').join(unsubLink);
      
      // Inject click trackers in simulated text blocks
      const clickTracker = `${appUrl}/api/tracking/click/${emailId}?url=${encodeURIComponent(lead.website)}`;
      specBody += `\n\n[Website Link Tracker]: ${clickTracker}`;

      // Inject 1x1 secret pixel open tracker image at the bottom of the email HTML simulator
      specBody += `\n<img src="${appUrl}/api/tracking/open/${emailId}" width="1" height="1" style="display:none;" />`;

      const newMail: SentEmail = {
        id: emailId,
        campaignId: newCampaign.id,
        leadId: lead.id,
        leadName: lead.name,
        leadEmail: primaryEmail,
        subject: specSubject,
        body: specBody,
        status: 'sent', // Initially dispatched
        sentAt: new Date().toISOString()
      };

      db.sentEmails.push(newMail);
      
      // Update outreachStatus of lead
      const lIndex = db.leads.findIndex(l => l.id === lead.id);
      if (lIndex !== -1) {
        db.leads[lIndex].outreachStatus = 'sent';
      }
    }
  });

  saveDatabase(db);
  res.json(newCampaign);
});

// Sent Emails API
app.get('/api/sent-emails', (req, res) => {
  const db = getDatabase();
  res.json(db.sentEmails);
});

// Manual campaign simulator: Trigger events to simulate replies and opens for a campaign
app.post('/api/simulator/trigger-activity', (req, res) => {
  const { emailId, eventType } = req.body; // eventType: 'open' | 'reply' | 'click'
  if (!emailId || !eventType) {
    return res.status(400).json({ error: 'Email ID and Event Type are required.' });
  }

  const db = getDatabase();
  const mailIndex = db.sentEmails.findIndex(e => e.id === emailId);
  if (mailIndex === -1) {
    return res.status(404).json({ error: 'Sent email not found' });
  }

  const mail = db.sentEmails[mailIndex];
  if (eventType === 'open' && mail.status === 'sent') {
    db.sentEmails[mailIndex].status = 'opened';
    db.sentEmails[mailIndex].openedAt = new Date().toISOString();
  } else if (eventType === 'click') {
    if (db.sentEmails[mailIndex].status === 'sent' || db.sentEmails[mailIndex].status === 'opened') {
      db.sentEmails[mailIndex].status = 'opened'; // click implies open
      db.sentEmails[mailIndex].openedAt = db.sentEmails[mailIndex].openedAt || new Date().toISOString();
    }
    db.sentEmails[mailIndex].clickedAt = new Date().toISOString();
  } else if (eventType === 'reply') {
    db.sentEmails[mailIndex].status = 'replied';
    db.sentEmails[mailIndex].repliedAt = new Date().toISOString();
  }

  // Propagate to lead's state
  const leadIndex = db.leads.findIndex(l => l.id === mail.leadId);
  if (leadIndex !== -1) {
    db.leads[leadIndex].outreachStatus = db.sentEmails[mailIndex].status;
  }

  saveDatabase(db);
  res.json({ success: true, mail: db.sentEmails[mailIndex] });
});

// System settings API
app.get('/api/settings', (req, res) => {
  const db = getDatabase();
  res.json(db.settings);
});

app.post('/api/settings', (req, res) => {
  const { rateLimitPerDay, warmupMode, domainSafetyReputation, unsubscribeLinkEnabled, warmupCurrentDailyLimit, senderProfile } = req.body;
  const db = getDatabase();
  db.settings = {
    rateLimitPerDay: rateLimitPerDay ?? db.settings.rateLimitPerDay,
    warmupMode: warmupMode ?? db.settings.warmupMode,
    domainSafetyReputation: domainSafetyReputation ?? db.settings.domainSafetyReputation,
    unsubscribeLinkEnabled: unsubscribeLinkEnabled ?? db.settings.unsubscribeLinkEnabled,
    warmupCurrentDailyLimit: warmupCurrentDailyLimit ?? db.settings.warmupCurrentDailyLimit,
    senderProfile: senderProfile ?? db.settings.senderProfile
  };
  saveDatabase(db);
  res.json(db.settings);
});

// ---------------- TRACKING LINK ENDPOINTS -----------------

// 1. Open tracker endpoint
app.get('/api/tracking/open/:emailId', (req, res) => {
  const emailId = req.params.emailId;
  const db = getDatabase();
  const idx = db.sentEmails.findIndex(e => e.id === emailId);
  if (idx !== -1) {
    const mail = db.sentEmails[idx];
    if (mail.status === 'sent') {
      db.sentEmails[idx].status = 'opened';
      db.sentEmails[idx].openedAt = new Date().toISOString();
      
      const leadIdx = db.leads.findIndex(l => l.id === mail.leadId);
      if (leadIdx !== -1) {
        db.leads[leadIdx].outreachStatus = 'opened';
      }
      
      saveDatabase(db);
      console.log(`Tracking Event: Opened email ${emailId} for ${mail.leadName}`);
    }
  }

  // Return a transparent 1x1 GIF
  const gifBase64 = 'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const imgBuffer = Buffer.from(gifBase64, 'base64');
  res.writeHead(200, {
    'Content-Type': 'image/gif',
    'Content-Length': imgBuffer.length,
    'Cache-Control': 'no-store, no-cache, must-revalidate, private'
  });
  res.end(imgBuffer);
});

// 2. Click tracker endpoint
app.get('/api/tracking/click/:emailId', (req, res) => {
  const emailId = req.params.emailId;
  const targetUrl = (req.query.url as string) || 'https://google.com';
  
  const db = getDatabase();
  const idx = db.sentEmails.findIndex(e => e.id === emailId);
  if (idx !== -1) {
    const mail = db.sentEmails[idx];
    if (mail.status === 'sent' || mail.status === 'opened') {
      db.sentEmails[idx].status = 'opened'; // implies open
      db.sentEmails[idx].openedAt = mail.openedAt || new Date().toISOString();
    }
    db.sentEmails[idx].clickedAt = new Date().toISOString();
    
    const leadIdx = db.leads.findIndex(l => l.id === mail.leadId);
    if (leadIdx !== -1) {
      db.leads[leadIdx].outreachStatus = 'opened';
    }
    saveDatabase(db);
    console.log(`Tracking Event: Clicked link in email ${emailId} -> Redirecting to ${targetUrl}`);
  }

  // Redirect to original site
  res.redirect(targetUrl);
});

// 3. Unsubscribe tracker endpoint
app.get('/api/tracking/unsubscribe/:emailId', (req, res) => {
  const emailId = req.params.emailId;
  const db = getDatabase();
  const idx = db.sentEmails.findIndex(e => e.id === emailId);
  
  if (idx !== -1) {
    const mail = db.sentEmails[idx];
    db.sentEmails[idx].status = 'unsubscribed';
    
    const leadIdx = db.leads.findIndex(l => l.id === mail.leadId);
    if (leadIdx !== -1) {
      db.leads[leadIdx].outreachStatus = 'unsubscribed';
    }
    saveDatabase(db);
    console.log(`Tracking Event: Unsubscribed lead ${mail.leadName} via email ${emailId}`);
    
    // Serve a simple HTML opt-out landing page
    res.setHeader('Content-Type', 'text/html');
    res.send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <title>Unsubscribe Confirmation</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; text-align: center; padding: 50px; background-color: #f9fafb; color: #111827; }
            .card { max-width: 480px; margin: 0 auto; background: white; padding: 40px; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #e5e7eb; }
            h1 { font-size: 20px; font-weight: 600; margin-bottom: 12px; }
            p { font-size: 14px; color: #4b5563; line-height: 1.5; margin-bottom: 24px; }
            .badge { background-color: #f3f4f6; color: #1f2937; padding: 6px 12px; border-radius: 9999px; font-size: 12px; font-weight: 500; }
          </style>
        </head>
        <body>
          <div class="card">
            <h1>Opt-out Confirmed</h1>
            <p>You have been successfully unsubscribed from future cold pitches for <strong>${mail.leadName}</strong>. You will not receive any further communications from this campaign queue.</p>
            <span class="badge">Unsubscribed: ${mail.leadEmail}</span>
          </div>
        </body>
      </html>
    `);
  } else {
    res.status(404).send('Invalid email token');
  }
});

// ----------------- VITE MIDDLEWARE CONFIGURATION -----------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LeadReach Outreach MVP server running on host 0.0.0.0, port ${PORT}`);
  });
}

startServer();
