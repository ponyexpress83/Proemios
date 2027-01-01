/** Scanner configuration is server-only. Never forward files to a guessed or redirected URL. */
export function scannerEndpoint(): URL | null {
  const raw=process.env.FILE_SCANNER_URL?.trim(), token=process.env.FILE_SCANNER_TOKEN?.trim();
  if(!raw || !token)return null;
  try {
    const url=new URL(raw);
    if(url.protocol!=="https:"||url.username||url.password||url.hash)return null;
    return url;
  } catch { return null; }
}
export function scannerConfigured(): boolean { return scannerEndpoint()!==null; }
