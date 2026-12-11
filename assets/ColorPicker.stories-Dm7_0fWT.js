import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{g as t,n}from"./iframe-BOoa_ELv.js";import{a as r,n as i}from"./styles-BdAyO4__.js";import{n as a,t as o}from"./ColorPicker-CjEuma3O.js";import{n as s,r as c,t as l}from"./test-CyDwqjgh.js";function u({value:e,onChange:t,...n}){let[r,i]=(0,d.useState)(e);return(0,f.jsxs)(`div`,{className:`ie-editor`,style:{display:`grid`,gap:`1rem`},children:[(0,f.jsx)(o,{...n,value:r,onChange:e=>{t(e),i(e)}}),(0,f.jsxs)(`p`,{style:{color:r,fontSize:`1.5rem`,fontWeight:700},children:[`The text in `,r]})]})}var d,f,p,m,h,g,_,v,y;function b(){return(b=e((()=>{d=t(),a(),r(),c(),f=n(),p={title:`Image Editor/ColorPicker`,component:o,render:e=>(0,f.jsx)(u,{...e}),parameters:{layout:`centered`,docs:{description:{component:`The editor's own color picker: a button with the color, which opens the palette of the site, a saturation and brightness area, a hue slider and the hex code. A host can replace it, as the Volto add-on does with Plone's components and the Aurora add-on with Quanta's.`}}},args:{label:`Text color`,value:`#007eb1`,palette:i.colors,portalContainer:null,onChange:s()}},m={play:async({args:e,canvas:t,userEvent:n})=>{await n.click(t.getByRole(`button`,{name:`Text color: #007eb1`}));let r=await t.findByRole(`dialog`,{name:`Text color`});await l(r).toBeVisible(),await n.click(t.getByRole(`button`,{name:`#2e8540`})),await l(e.onChange).toHaveBeenCalledWith(`#2e8540`)}},h={args:{value:`#000000`}},g={args:{value:`#8a1538`,palette:[`#8a1538`,`#005b96`,`#2e8540`,`#f29f05`,`#1f2328`,`#ffffff`]}},_={args:{palette:[]}},v={args:{disabled:!0}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  play: async ({
    args,
    canvas,
    userEvent
  }) => {
    await userEvent.click(canvas.getByRole('button', {
      name: 'Text color: #007eb1'
    }));
    const picker = await canvas.findByRole('dialog', {
      name: 'Text color'
    });
    await expect(picker).toBeVisible();
    await userEvent.click(canvas.getByRole('button', {
      name: '#2e8540'
    }));
    await expect(args.onChange).toHaveBeenCalledWith('#2e8540');
  }
}`,...m.parameters?.docs?.source}}},h.parameters={...h.parameters,docs:{...h.parameters?.docs,source:{originalSource:`{
  args: {
    value: '#000000'
  }
}`,...h.parameters?.docs?.source}}},g.parameters={...g.parameters,docs:{...g.parameters?.docs,source:{originalSource:`{
  args: {
    value: '#8a1538',
    palette: ['#8a1538', '#005b96', '#2e8540', '#f29f05', '#1f2328', '#ffffff']
  }
}`,...g.parameters?.docs?.source}}},_.parameters={..._.parameters,docs:{..._.parameters?.docs,source:{originalSource:`{
  args: {
    palette: []
  }
}`,..._.parameters?.docs?.source}}},v.parameters={...v.parameters,docs:{...v.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...v.parameters?.docs?.source}}},y=[`Default`,`StartingFromBlack`,`CustomSitePalette`,`WithoutPalette`,`Disabled`]})))()}b();export{g as CustomSitePalette,m as Default,v as Disabled,h as StartingFromBlack,_ as WithoutPalette,y as __namedExportsOrder,p as default};