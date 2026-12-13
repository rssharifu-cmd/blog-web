export interface DemoSite {
  id: string;
  title: string;
  category: string;
  url: string;
  description?: string;
}

export interface Article {
  id: string;
  title: string;
  slug: string;
  content: string;
  shortDescription: string;
  categoryId: string;
  tags: string[];
  status: 'draft' | 'published';
  featuredImage: string;
  featuredImageAlt?: string;
  seoTitle: string;
  focusKeyword: string;
  contentBlocks?: any;
  seoDescription: string;
  canonicalUrl: string;
  publishedAt: string;
  readingTime: number;
  views: number;
  author: string;
  faq: { question: string; answer: string }[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
}

export interface SiteSettings {
  siteName: string;
  siteDescription: string;
  contactEmail: string;
  logoUrl: string;
  founderImageUrl?: string;
  footerText: string;
  affiliateDisclosure: string;
  googleAnalyticsId?: string;
  googleSearchConsoleVerification?: string;
  demoSites?: DemoSite[];
}

export interface UserSession {
  token: string;
  username: string;
  expiresAt: string;
}

export interface AdminAccessRequest {
  id: string;
  email: string;
  status: 'pending' | 'approved' | 'denied';
  requested_at: string;
}

export interface ArticleInput {
  title: string;
  slug: string;
  content: string;
  shortDescription: string;
  categoryId: string;
  tags: string[];
  status: 'draft' | 'published';
  featuredImage: string;
  featuredImageAlt?: string;
  seoTitle: string;
  focusKeyword: string;
  contentBlocks?: any;
  seoDescription: string;
  canonicalUrl: string;
  author: string;
  faq: { question: string; answer: string }[];
}
