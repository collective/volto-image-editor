import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{g as t,n}from"./iframe-BOoa_ELv.js";import"./styles-BdAyO4__.js";import{n as r,t as i}from"./ImageEditor-DjDSpYWI.js";import{a,c as o,n as s,o as c,r as l,s as u,t as d}from"./fixtures-DZyJfip0.js";import{i as f,n as p,r as m,t as h}from"./test-CyDwqjgh.js";function g({onSave:e,onCancel:t,...n}){let[r,a]=(0,_.useState)(!0),[o,s]=(0,_.useState)(null);return(0,v.jsxs)(`div`,{style:{padding:`1rem`},children:[(0,v.jsx)(`button`,{type:`button`,onClick:()=>a(!0),children:`Edit image`}),o&&(0,v.jsxs)(`div`,{style:{marginTop:`1rem`},children:[(0,v.jsxs)(`p`,{children:[`Saved `,o.contentType,` (`,o.width,`×`,o.height,`)`]}),(0,v.jsx)(`img`,{src:o.dataUrl,alt:`The saved result`,style:{maxWidth:420,border:`1px solid #d0d4da`}})]}),r&&(0,v.jsx)(i,{...n,onCancel:()=>{t(),a(!1)},onSave:t=>{e(t),s(t),a(!1)}})]})}var _,v,y,b,x,S,C,w,T,E,D;function O(){return(O=e((()=>{_=t(),r(),u(),m(),v=n(),y={title:`Image Editor/Editor`,component:i,render:e=>(0,v.jsx)(g,{...e}),parameters:{layout:`fullscreen`,a11y:{context:`body`},docs:{description:{component:`The editor, with its own color picker: a modal dialog with the toolbar, the canvas, the layers and the properties of the selected layer. Each add-on opens it from the image fields of its forms, with its own color picker.`}}},args:{title:`landscape.png`,services:s,onSave:p(),onCancel:p()}},b={args:{design:d},play:async({args:e,canvas:t,canvasElement:n,userEvent:r})=>{let i=f(n.ownerDocument.body),a=f(await i.findByRole(`dialog`)),o=await a.findByRole(`navigation`,{name:`Layers`});await h(o).toHaveTextContent(`Headline`),await h(a.getByRole(`toolbar`,{name:`Editor tools`})).toBeVisible(),await r.click(a.getByRole(`button`,{name:`Cancel`})),await h(e.onCancel).toHaveBeenCalled(),await h(i.queryByRole(`dialog`)).not.toBeInTheDocument(),await r.click(t.getByRole(`button`,{name:`Edit image`})),await h(await i.findByRole(`navigation`,{name:`Layers`})).toBeVisible()}},x={args:{src:l}},S={args:{design:a,title:`mascot.png`}},C={loaders:[async()=>({gif:o()})],render:(e,{loaded:t})=>(0,v.jsx)(g,{...e,design:{version:1,width:320,height:240,background:`#ffffff`,layers:[{id:`gif`,type:`image`,name:`Bouncing dot`,x:0,y:0,width:320,height:240,src:t.gif},{id:`caption`,type:`text`,name:`Caption`,x:20,y:180,width:280,height:44,text:`Animated GIF`,fontSize:32,bold:!0,align:`center`,color:`#14394f`}]}}),args:{title:`animation.gif`,sourceType:`image/gif`}},w={args:{design:d,locale:`pt-br`},play:async({canvasElement:e})=>{let t=f(e.ownerDocument.body);await h(await t.findByRole(`button`,{name:`Cancelar`})).toBeVisible()}},T={args:{design:c,title:`badge.png`}},E={args:{src:l,title:`restricted.png`,settings:{tools:{images:!1,shapes:!1,filters:!1,backgroundRemoval:!1}}},play:async({canvasElement:e})=>{let t=f(e.ownerDocument.body);await h(await t.findByRole(`button`,{name:`Add text`})).toBeVisible(),await h(t.queryByRole(`button`,{name:`Add shape`})).not.toBeInTheDocument()}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    design: DESIGN
  },
  play: async ({
    args,
    canvas,
    canvasElement,
    userEvent
  }) => {
    const page = within(canvasElement.ownerDocument.body);
    const dialog = within(await page.findByRole('dialog'));
    const layers = await dialog.findByRole('navigation', {
      name: 'Layers'
    });
    await expect(layers).toHaveTextContent('Headline');
    await expect(dialog.getByRole('toolbar', {
      name: 'Editor tools'
    })).toBeVisible();
    await userEvent.click(dialog.getByRole('button', {
      name: 'Cancel'
    }));
    await expect(args.onCancel).toHaveBeenCalled();
    await expect(page.queryByRole('dialog')).not.toBeInTheDocument();
    // The host opens it again.
    await userEvent.click(canvas.getByRole('button', {
      name: 'Edit image'
    }));
    await expect(await page.findByRole('navigation', {
      name: 'Layers'
    })).toBeVisible();
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    src: PICTURE
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  args: {
    design: SUBJECT_DESIGN,
    title: 'mascot.png'
  }
}`,...S.parameters?.docs?.source}}},C.parameters={...C.parameters,docs:{...C.parameters?.docs,source:{originalSource:`{
  loaders: [async () => ({
    gif: makeSampleGif()
  })],
  render: (args, {
    loaded
  }) => <EditorStory {...args} design={{
    version: 1,
    width: 320,
    height: 240,
    background: '#ffffff',
    layers: [{
      id: 'gif',
      type: 'image',
      name: 'Bouncing dot',
      x: 0,
      y: 0,
      width: 320,
      height: 240,
      src: loaded.gif as string
    }, {
      id: 'caption',
      type: 'text',
      name: 'Caption',
      x: 20,
      y: 180,
      width: 280,
      height: 44,
      text: 'Animated GIF',
      fontSize: 32,
      bold: true,
      align: 'center',
      color: '#14394f'
    }]
  }} />,
  args: {
    title: 'animation.gif',
    sourceType: 'image/gif'
  }
}`,...C.parameters?.docs?.source}}},w.parameters={...w.parameters,docs:{...w.parameters?.docs,source:{originalSource:`{
  args: {
    design: DESIGN,
    locale: 'pt-br'
  },
  play: async ({
    canvasElement
  }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole('button', {
      name: 'Cancelar'
    })).toBeVisible();
  }
}`,...w.parameters?.docs?.source}}},T.parameters={...T.parameters,docs:{...T.parameters?.docs,source:{originalSource:`{
  args: {
    design: TRANSPARENT_DESIGN,
    title: 'badge.png'
  }
}`,...T.parameters?.docs?.source}}},E.parameters={...E.parameters,docs:{...E.parameters?.docs,source:{originalSource:`{
  args: {
    src: PICTURE,
    title: 'restricted.png',
    settings: {
      tools: {
        images: false,
        shapes: false,
        filters: false,
        backgroundRemoval: false
      }
    }
  },
  play: async ({
    canvasElement
  }) => {
    const page = within(canvasElement.ownerDocument.body);
    await expect(await page.findByRole('button', {
      name: 'Add text'
    })).toBeVisible();
    await expect(page.queryByRole('button', {
      name: 'Add shape'
    })).not.toBeInTheDocument();
  }
}`,...E.parameters?.docs?.source}}},D=[`WithLayers`,`FromAnImage`,`WithBackgroundTools`,`AnimatedGif`,`InPortuguese`,`TransparentCanvas`,`MinimalTools`]})))()}O();export{C as AnimatedGif,x as FromAnImage,w as InPortuguese,E as MinimalTools,T as TransparentCanvas,S as WithBackgroundTools,b as WithLayers,D as __namedExportsOrder,y as default};