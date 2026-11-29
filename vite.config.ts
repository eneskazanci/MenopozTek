import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

import fs from 'fs';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'vite-dev-settings-api',
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            // Inject Meta Pixel into HTML responses statically
            if (req.url && (req.url === '/' || req.url.startsWith('/index.html') || req.url.endsWith('.html'))) {
              try {
                const settingsPath = path.resolve(__dirname, 'public/settings.json');
                let pixelCode = '';
                if (fs.existsSync(settingsPath)) {
                  const raw = fs.readFileSync(settingsPath, 'utf-8');
                  const parsed = JSON.parse(raw);
                  const metaId = parsed?.siteContent?.metaPixelId?.trim();
                  if (metaId) {
                    if (metaId.includes('<script>') || metaId.includes('fbq(')) {
                      pixelCode = `\n<!-- Meta Pixel Code -->\n${metaId}\n<!-- End Meta Pixel Code -->\n`;
                    } else {
                      pixelCode = `\n<!-- Meta Pixel Code -->\n<script>\n!function(f,b,e,v,n,t,s)\n{if(f.fbq)return;n=f.fbq=function(){n.callMethod?\nn.callMethod.apply(n,arguments):n.queue.push(arguments)};\nif(!fbq._scriptLoaded){n.push=n;n.loaded=!0;n.version='2.0';\nn.queue=[];t=b.createElement(e);t.async=!0;\nt.src=v;s=b.getElementsByTagName(e)[0];\ns.parentNode.insertBefore(t,s)}(window,document,'script',\n'https://connect.facebook.net/en_US/fbevents.js');\nfbq('init', '${metaId}');\nfbq('track', 'PageView');\n</script>\n<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>\n<!-- End Meta Pixel Code -->\n`;
                    }
                  }
                }

                const indexPath = path.resolve(__dirname, 'index.html');
                let html = fs.readFileSync(indexPath, 'utf-8');
                // Remove old injected block if present to avoid duplicates
                html = html.replace(/<!-- Meta Pixel Code -->[\s\S]*?<!-- End Meta Pixel Code -->/g, '');
                if (pixelCode) {
                  html = html.replace('</head>', `${pixelCode}</head>`);
                  res.setHeader('Content-Type', 'text/html; charset=utf-8');
                  res.end(html);
                  return;
                }
              } catch (e) {}
            }

            if (req.url && (req.url.startsWith('/api/save.php') || req.url.startsWith('/api/save'))) {
              if (req.method === 'POST') {
                let body = '';
                req.on('data', (chunk) => {
                  body += chunk;
                });
                req.on('end', () => {
                  try {
                    const parsed = JSON.parse(body);
                    if (parsed && parsed.settings) {
                      parsed.settings.updatedAt = new Date().toISOString();
                      const jsonStr = JSON.stringify(parsed.settings, null, 2);
                      const dataPath = path.resolve(__dirname, 'public/api/data.json');
                      const settingsPath = path.resolve(__dirname, 'public/settings.json');
                      fs.writeFileSync(dataPath, jsonStr, 'utf-8');
                      fs.writeFileSync(settingsPath, jsonStr, 'utf-8');

                      // Also update index.html statically with pixel code
                      try {
                        const metaId = parsed.settings?.siteContent?.metaPixelId?.trim();
                        const indexPath = path.resolve(__dirname, 'index.html');
                        let html = fs.readFileSync(indexPath, 'utf-8');
                        html = html.replace(/<!-- Meta Pixel Code -->[\s\S]*?<!-- End Meta Pixel Code -->/g, '');
                        if (metaId) {
                          let pixelCode = '';
                          if (metaId.includes('<script>') || metaId.includes('fbq(')) {
                            pixelCode = `\n<!-- Meta Pixel Code -->\n${metaId}\n<!-- End Meta Pixel Code -->\n`;
                          } else {
                            pixelCode = `\n<!-- Meta Pixel Code -->\n<script>\n!function(f,b,e,v,n,t,s)\n{if(f.fbq)return;n=f.fbq=function(){n.callMethod?\nn.callMethod.apply(n,arguments):n.queue.push(arguments)};\nif(!fbq._scriptLoaded){n.push=n;n.loaded=!0;n.version='2.0';\nn.queue=[];t=b.createElement(e);t.async=!0;\nt.src=v;s=b.getElementsByTagName(e)[0];\ns.parentNode.insertBefore(t,s)}(window,document,'script',\n'https://connect.facebook.net/en_US/fbevents.js');\nfbq('init', '${metaId}');\nfbq('track', 'PageView');\n</script>\n<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${metaId}&ev=PageView&noscript=1"/></noscript>\n<!-- End Meta Pixel Code -->\n`;
                          }
                          html = html.replace('</head>', `${pixelCode}</head>`);
                        }
                        fs.writeFileSync(indexPath, html, 'utf-8');
                      } catch (e) {}

                      res.setHeader('Content-Type', 'application/json');
                      res.end(
                        JSON.stringify({
                          success: true,
                          message: 'Ayarlar ve Meta Pixel başarıyla kaydedildi (Tüm sayfalarda <head> arasına eklendi).',
                          updatedAt: parsed.settings.updatedAt,
                        })
                      );
                      return;
                    }
                  } catch (err: any) {
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ success: false, error: err.message }));
                    return;
                  }
                });
                return;
              }
            }
            next();
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
