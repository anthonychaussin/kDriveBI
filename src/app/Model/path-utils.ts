const PREFERRED_PATH = /(\/(?:users|shared|private|drive|home)[^\s"'<>]*)/i;
const ANY_PATH = /(\/[^\s"'<>]+)/;

export function extractPath(description: string | null | undefined): string | null {
  const desc = String(description || '');
  const match = desc.match(PREFERRED_PATH) || desc.match(ANY_PATH);
  if (!match) {
    return null;
  }
  return match[1].replace(/[.,;:]+$/, '');
}

export function folderOf(path: string, depth = 2): string {
  const parts = path.split('/').filter(Boolean);
  if (!parts.length) {
    return path;
  }
  return `/${parts.slice(0, Math.min(depth, parts.length)).join('/')}`;
}

export function extensionOf(path: string): string {
  const base = path.split('/').pop() || '';
  if (!base.includes('.') || base.startsWith('.')) {
    return '(sans ext)';
  }
  const ext = base.split('.').pop()?.toLowerCase() || '(sans ext)';
  return ext.length > 12 ? '(autre)' : ext;
}

export function isWriteAction(action: string): boolean {
  return [
    'file_create', 'file_update', 'file_rename', 'file_move', 'file_move_out',
    'file_update_mime_type', 'file_categorize', 'file_restore'
  ].includes(action);
}

export function isReadAction(action: string): boolean {
  return action === 'file_access';
}

export function isShareAction(action: string): boolean {
  return action.startsWith('file_share') || action.startsWith('share_link') ||
    action.startsWith('collaborative_folder');
}

export function isDeleteAction(action: string): boolean {
  return ['file_trash', 'file_trash_inherited', 'file_delete', 'trash_empty'].includes(action);
}
