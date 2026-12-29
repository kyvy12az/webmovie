const fs=require('fs'), names=['Cinematic Dark','Midnight Cinema','Premium Cinema'],svg=(w,h,b)=>`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}">${b}</svg>`
let board=''
names.forEach((name,i)=>{
let m=i===1,g=i===2,c=['#ff3347','#9364ff','#e4c18a'][i],bg=['#0b0b0d','#0e1023','#151410'][i],x=m?232:60,a=m?262:60,r=m?19:g?0:6,white='#fffaf4',mut='#c0bec8',font=g?'Georgia':'Arial'
let b=`<defs><linearGradient id="shade${i}"><stop stop-color="${bg}" stop-opacity=".97"/><stop offset=".65" stop-color="${bg}" stop-opacity="0"/></linearGradient></defs>`
let box=(x,y,w,h,f,t=0)=>b+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${t}" fill="${f}"/>`,txt=(x,y,s,l,f=white,w=400,fam='Arial')=>b+=`<text x="${x}" y="${y}" font-family="${fam}" font-size="${s}" font-weight="${w}" fill="${f}">${l}</text>`,pic=(j,x,y,w,h)=>b+=`<image x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="none" xlink:href="data:image/jpeg;base64,${fs.readFileSync(j+'.jpg').toString('base64')}"/>`
box(0,0,1200,990,bg)
if(m){box(0,0,201,990,'#181a33');box(18,105,165,44,'#392d68',12);txt(28,395,12,'CÁ NHÂN',mut);txt(35,442,16,'Đã lưu');txt(35,492,16,'Lịch sử');box(232,22,380,42,'#202442',21);txt(256,49,15,'Tìm phim, diễn viên...',mut)}
if(g){box(60,80,1080,1,'#655944');box(60,506,1080,1,'#655944')}
txt(m?26:60,53,30,g?'V E L O R A':m?'◈ Velora':'VELORA',c,700,font)
;['Trang chủ','Phim lẻ','Phim bộ','Thể loại','Kho phim'].forEach((n,j)=>txt(m?36:310+j*111,m?133+j*51:49,16,n,j?mut:white,j?400:700))
if(!m)txt(958,49,15,'Tìm kiếm',mut)
box(1061,24,101,36,m?'#333554':g?'#363025':'#29292e',r);txt(1074,47,15,'Đăng nhập')
b+='<g id="Spotlight">'
let l=g?515:m?232:0,y=m?89:g?110:78,width=g?625:m?936:1200,h=g?365:m?394:438
pic(0,l,y,width,h)
if(!g)box(l,y,width,h,'url(#shade'+i+')')
txt(a,162,13,g?'T U Y Ể N   C H Ọ N    /    0 1':'P H I M   N Ổ I   B Ậ T',m?'#c2a6ff':c,700)
txt(a,241,g?58:m?56:74,g?'Quỹ Đạo':m?'Quỹ Đạo':'QUỸ ĐẠO',white,g?400:700,font)
txt(a,282,16,'★  8.7', '#ffce70',700);txt(a+70,282,15,'2026     •     2 giờ 08 phút     •     Viễn tưởng',mut)
txt(a,326,17,'Một tín hiệu từ quỹ đạo bị bỏ hoang dẫn Linh')
txt(a,352,17,'đến bí mật về chuyến bay cuối của cha cô.')
box(a,388,157,49,c,m?25:r);txt(a+23,419,17,'▶   Xem ngay',g?bg:white,700)
txt(a+185,419,17,'＋  Lưu phim',white)
if(!g)for(let j=0;j<4;j++)box(1015+j*33,450,26,4,j?'#888897':c,2)
b+='</g><g id="Collection">'
if(m){['Tất cả','Hành động','Tình cảm','Kinh dị','Cổ trang'].forEach((v,j)=>{box(x+j*135,506,122,36,j?'#242640':c,18);txt(x+21+j*135,529,15,v)})}
txt(x,589,g?32:26,g?'Tuyển phim trong tuần':m?'Dành cho bạn':'Thịnh hành hôm nay',g?c:white,g?400:700,font)
txt(1050,587,16,'Xem tất cả  →',g?c:mut)
let w=m?219:255
;['Đêm đỏ','Hẹn ở Amalfi','Rừng im lặng','Kiếm trong tuyết'].forEach((n,j)=>{
let p=x+j*(w+20)
b+='<g id="Movie'+j+'">'
pic(j+1,p,615,w,m?275:285)
if(!g){box(p+10,626,48,25,m?'#242640':c,r);txt(p+20,644,13,m?'HD':'0'+(j+1),white,700)}
txt(p,931,20,n,white,g?400:700,font);txt(p,957,15,['Hành động','Tình cảm','Kinh dị','Cổ trang'][j]+'   •   '+(2026-j),mut)
b+='</g>'})
b+='</g>'
fs.writeFileSync((i+1)+'.svg',svg(1200,990,b))
board+=`<g id="${name}" transform="translate(${i*1250},85)"><text y="-28" fill="${c}" font-family="Arial" font-size="38" font-weight="700">0${i+1}   ${name}</text>${b}</g>`
})
let all=svg(3700,1075,board)
fs.writeFileSync('Velora.svg',all)
fs.writeFileSync('index.html','<meta charset=utf-8><title>Velora</title><style>body{background:#25262b;text-align:center}button{padding:12px;margin:10px;background:#444550;color:white;border:none;cursor:pointer}img{width:96%;max-width:1800px}</style>'+['So sánh',...names].map((n,i)=>'<button onclick="document.images[0].src=\''+(i||'Velora')+'.svg\'">'+n+'</button>').join('')+'<br><img src="Velora.svg">')
