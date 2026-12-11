import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{i as t,n,t as r}from"./gif-BCwafYcV.js";function i(){let e=[[0,126,177],[46,133,64],[242,159,5],[224,54,122]].map(([e,t,n],r)=>{let i=new Uint8ClampedArray(76800),a=35+r*30;for(let r=0;r<120;r++)for(let o=0;o<160;o++){let s=(r*160+o)*4,c=(o-a)**2+(r-60)**2<=676;i[s]=c?e:244,i[s+1]=c?t:247,i[s+2]=c?n:250,i[s+3]=255}return{width:160,height:120,data:i,delay:250}});return n(r(e,0))}var a,o,s,c,l,u,d,f,p,m;function h(){return(h=e((()=>{t(),a=e=>`data:image/svg+xml;utf8,${encodeURIComponent(e)}`,o=a(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a5ca8"/><stop offset="1" stop-color="#69d2e7"/>
    </linearGradient></defs>
    <rect width="1200" height="800" fill="url(#g)"/>
    <circle cx="900" cy="250" r="140" fill="#fbe9a0"/>
    <path d="M0 640 L300 420 L520 600 L760 380 L1200 700 L1200 800 L0 800Z" fill="#14394f"/>
  </svg>`),s=`<circle cx="300" cy="300" r="180" fill="#007eb1"/>
    <circle cx="240" cy="260" r="32" fill="#ffffff"/>
    <circle cx="360" cy="260" r="32" fill="#ffffff"/>
    <path d="M210 350 Q300 430 390 350" fill="none" stroke="#ffffff" stroke-width="24" stroke-linecap="round"/>`,c=a(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    <rect width="600" height="600" fill="#e6f4fa"/>
    ${s}
  </svg>`),l=a(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600">
    ${s}
  </svg>`),u={version:1,width:1200,height:800,background:`#ffffff`,layers:[{id:`photo`,type:`image`,name:`Landscape`,x:0,y:0,width:1200,height:800,src:o},{id:`band`,type:`shape`,shape:`rectangle`,name:`Card`,x:80,y:520,width:620,height:170,fill:`#ffffffd9`,radius:16},{id:`title`,type:`text`,name:`Headline`,x:110,y:545,width:560,height:120,text:`Plone Conference
image editor`,fontSize:50,bold:!0,color:`#14394f`,lineHeight:1.2}]},d={version:1,width:800,height:800,background:null,layers:[{id:`badge`,type:`shape`,shape:`ellipse`,name:`Badge`,x:150,y:150,width:500,height:500,fill:`#007eb1`,stroke:`#ffffff`,strokeWidth:16},{id:`label`,type:`text`,name:`Label`,x:200,y:345,width:400,height:110,text:`PLONE 6`,fontSize:72,bold:!0,align:`center`,color:`#ffffff`}]},f={version:1,width:600,height:600,background:null,layers:[{id:`subject`,type:`image`,name:`Subject`,x:0,y:0,width:600,height:600,src:c}]},p=[{id:`bg`,type:`shape`,shape:`rectangle`,name:`Background band`,x:0,y:0,width:800,height:450,fill:`#0a5ca8`},{id:`star`,type:`shape`,shape:`star`,name:`Highlight star`,x:560,y:40,width:140,height:140,fill:`#f29f05`},{id:`title`,type:`text`,name:`Headline`,x:60,y:160,width:480,height:90,text:`Plone Layered Editor`,fontSize:44,bold:!0,color:`#ffffff`}],m={searchImages:async e=>{let t=[{id:`1`,title:`Landscape`,url:o,thumbnail:o},{id:`2`,title:`Plone Mascot`,url:c,thumbnail:c}],n=e.trim().toLowerCase();return n?t.filter(e=>e.title.toLowerCase().includes(n)):t},removeBackground:async()=>(await new Promise(e=>setTimeout(e,350)),l)}})))()}export{f as a,i as c,p as i,m as n,d as o,o as r,h as s,u as t};