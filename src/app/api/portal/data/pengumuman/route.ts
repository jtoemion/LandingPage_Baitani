import { getContent } from '@/lib/portal/jemaat-content';

export async function GET() {
  return getContent('pengumuman');
}
