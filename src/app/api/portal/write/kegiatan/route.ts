import { NextRequest } from 'next/server';
import { deleteContent, saveContent } from '@/lib/portal/jemaat-content';

export async function POST(request: NextRequest) {
  return saveContent('kegiatan', request);
}

export async function DELETE(request: NextRequest) {
  return deleteContent('kegiatan', request);
}
