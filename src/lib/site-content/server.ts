import { gasGet } from '@/lib/portal/gas';
import { mergeSiteContent, type SiteContent } from './content';

/**
 * Landing content as the public site should show it: whatever the church's
 * Sheet holds through Apps Script, merged over the seed. No auth, and a
 * backend that is down or unconfigured never breaks the landing page.
 */
export async function loadSiteContent(): Promise<SiteContent> {
  const result = await gasGet<unknown>('getSiteContent');
  if (!result.ok) return mergeSiteContent(null);
  return mergeSiteContent(result.data);
}
