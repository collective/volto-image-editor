import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{g as t,n}from"./iframe-BOoa_ELv.js";import{r,t as i}from"./ImageEditorDialog-DK_XwiT1.js";import{o as a,t as o}from"./fixtures-DZyJfip0.js";import{n as s,r as c,t as l}from"./fixtures-CBhnr91s.js";import{i as u,n as d,r as f,t as p}from"./test-CKcVYAQO.js";function m({onSave:e,onClose:t,...n}){let[r,a]=(0,h.useState)(!0);return(0,g.jsxs)(`div`,{style:{padding:`1rem`},children:[(0,g.jsx)(`button`,{type:`button`,onClick:()=>a(!0),children:`Edit image`}),r&&(0,g.jsx)(i,{...n,onClose:()=>{t(),a(!1)},onSave:(t,n)=>{e(t,n),a(!1)}})]})}var h,g,_,v,y,b,x,S,C;function w(){return(w=e((()=>{h=t(),r(),s(),f(),g=n(),_={title:`Image Editor/Editor`,component:i,render:e=>(0,g.jsx)(m,{...e}),decorators:[c],parameters:{layout:`fullscreen`,a11y:{context:`body`},docs:{description:{component:`The editor in Plone Aurora: the core's editor in Quanta's colours, with Quanta's color picker, the settings of the site, and its services through the add-on's routes. The image widget opens it.`}}},args:{value:l,keepDesign:!0,contextPath:`/news/photo`,locale:`en`,onSave:d(),onClose:d()}},v={args:{design:o},play:async({canvasElement:e,userEvent:t})=>{let n=u(e.ownerDocument.body),r=await n.findByRole(`navigation`,{name:`Layers`});await p(r).toHaveTextContent(`Headline`),await t.click(n.getByRole(`button`,{name:`Add text`})),await p(r).toHaveTextContent(`Text`),await t.click(n.getByRole(`button`,{name:/^Color: #/}));let i=await n.findByRole(`dialog`,{name:`Color`});await p(u(i).getByRole(`textbox`,{name:`Hex`})).toBeInTheDocument()}},y={},b={args:{design:a}},x={args:{design:o,locale:`pt-br`}},S={parameters:{siteSettings:null}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    design: DESIGN
  },
  play: async ({
    canvasElement,
    userEvent
  }) => {
    const page = within(canvasElement.ownerDocument.body);
    const layers = await page.findByRole('navigation', {
      name: 'Layers'
    });
    await expect(layers).toHaveTextContent('Headline');
    await userEvent.click(page.getByRole('button', {
      name: 'Add text'
    }));
    await expect(layers).toHaveTextContent('Text');
    // Quanta's color picker for the new text, which opens in the editor's
    // dialog, where it can be used
    await userEvent.click(page.getByRole('button', {
      name: /^Color: #/
    }));
    const picker = await page.findByRole('dialog', {
      name: 'Color'
    });
    await expect(within(picker).getByRole('textbox', {
      name: 'Hex'
    })).toBeInTheDocument();
  }
}`,...v.parameters?.docs?.source}}},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`{
  args: {
    design: TRANSPARENT_DESIGN
  }
}`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`{
  args: {
    design: DESIGN,
    locale: 'pt-br'
  }
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`{
  parameters: {
    siteSettings: null
  }
}`,...S.parameters?.docs?.source}}},C=[`WithLayers`,`FromAnImage`,`TransparentCanvas`,`InPortuguese`,`WithoutTheBackendAddOn`]})))()}w();export{y as FromAnImage,x as InPortuguese,b as TransparentCanvas,v as WithLayers,S as WithoutTheBackendAddOn,C as __namedExportsOrder,_ as default};