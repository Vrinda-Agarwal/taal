const http=require("http"),fs=require("fs"),path=require("path");const root=process.argv[2];
const mt={".html":"text/html",".js":"text/javascript",".css":"text/css",".ttf":"font/ttf",".txt":"text/plain; charset=utf-8",".svg":"image/svg+xml"};
http.createServer((q,r)=>{let p=path.join(root,q.url.split("?")[0]);if(p.endsWith("/"))p+="index.html";fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{"content-type":mt[path.extname(p)]||"text/plain"});r.end(d)})}).listen(8765);
