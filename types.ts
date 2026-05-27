export interface BusinessLead {
  id: string;
  name: string;
  address: string;
  phone: string;
  website: string;
  mapsLink: string;
  rating: number;
  reviewsCount: number;
  category: string;
  city: string;
  emails: string[];
  extractionStatus: 'pending' | 'extracting' | 'completed' | 'failed';
  websiteContentSnippet?: string;
  dateAdded: string;
  outreachStatus: 'none' | 'queued' | 'sent' | 'opened' | 'replied' | 'unsubscribed';
}

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  body: string;
}

export interface OutreachCampaign {
  id: string;
  name: string;
  templateId: string;
  leadIds: string[];
  status: 'active' | 'paused' | 'completed';
  dateCreated: string;
}

export interface SentEmail {
  id: string;
  campaignId: string;
  leadId: string;
  leadName: string;
  leadEmail: string;
  subject: string;
  body: string;
  status: 'sent' | 'opened' | 'replied' | 'unsubscribed';
  sentAt: string;
  openedAt?: string;
  repliedAt?: string;
  clickedAt?: string;
}

export interface SenderProfile {
  provider: 'gmail' | 'smtp' | 'api';
  email: string;
  name: string;
  connected: boolean;
  smtpServer?: string;
  smtpPort?: number;
  smtpUser?: string;
  apiKey?: string;
}

export interface EmailLogsAndSettings {
  rateLimitPerDay: number;
  warmupMode: boolean;
  domainSafetyReputation: number; // 0 to 100
  unsubscribeLinkEnabled: boolean;
  warmupCurrentDailyLimit: number;
  senderProfile: SenderProfile;
}
