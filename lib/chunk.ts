export function normalizeEmail(value: string) { return value.trim().toLowerCase(); }

export function getAllowedAdminEmails() {
  return (process.env.ALLOWED_ADMIN_EMAILS || "")
    .split(",").map(normalizeEmail).filter(Boolean);
}

export function chunkText(text: string, chunkSize = 3200, overlap = 600) {
  const cleaned = text.replace(/\r\n/g,"\n").replace(/[\t ]+\n/g,"\n").trim();
  if (!cleaned) return [];

  if (/<<<CHUNK_END[^>]*>>>/.test(cleaned)) {
    const pieces = cleaned.split(/<<<CHUNK_END[^>]*>>>/g).map(part => part.trim()).filter(Boolean);
    return pieces.map(part => {
      const idMatch = part.match(/(?:CHUNK_ID|FAQ_ID)\s*[:=]\s*([^\n\r]+)/i);
      return { text: part, source_id: idMatch?.[1]?.trim() || null };
    });
  }

  const paragraphs = cleaned.split(/\n\n+/).map(p => p.trim()).filter(Boolean);
  const chunks: { text: string; source_id: null }[] = [];
  let current = "";
  for (const paragraph of paragraphs) {
    if ((current.length + paragraph.length + 2) <= chunkSize) {
      current = current ? `${current}\n\n${paragraph}` : paragraph;
    } else {
      if (current) chunks.push({ text: current, source_id: null });
      if (paragraph.length <= chunkSize) {
        current = paragraph;
      } else {
        for (let start = 0; start < paragraph.length; start += chunkSize - overlap) {
          chunks.push({ text: paragraph.slice(start, start + chunkSize), source_id: null });
          if (start + chunkSize >= paragraph.length) break;
        }
        current = "";
      }
    }
  }
  if (current) chunks.push({ text: current, source_id: null });
  return chunks;
}
