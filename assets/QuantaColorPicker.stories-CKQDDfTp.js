import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{g as t,n}from"./iframe-BOoa_ELv.js";import{a as r,n as i}from"./styles-BdAyO4__.js";import{n as a,t as o}from"./QuantaColorPicker-93SaTzvG.js";import{n as s,r as c,t as l}from"./test-CKcVYAQO.js";function u({value:e,onChange:t,...n}){let[r,i]=(0,d.useState)(e),[a,s]=(0,d.useState)(null);return(0,f.jsxs)(`div`,{className:`ie-editor`,style:{display:`grid`,gap:`1rem`},children:[(0,f.jsx)(o,{...n,value:r,portalContainer:a,onChange:e=>{t(e),i(e)}}),(0,f.jsxs)(`p`,{style:{color:r,fontSize:`1.5rem`,fontWeight:700},children:[`The text in `,r]}),(0,f.jsx)(`div`,{ref:s})]})}var d,f,p,m,h,g,_,v;function y(){return(y=e((()=>{d=t(),r(),a(),c(),f=n(),p={title:`Image Editor/Quanta ColorPicker`,component:o,render:e=>(0,f.jsx)(u,{...e}),parameters:{layout:`centered`,docs:{description:{component:`The editor's color picker in Plone Aurora: Quanta's button, popover and swatches, with React Aria's color area, hue slider and hex field. The add-on gives it to the editor in place of the core's own.`}}},args:{label:`Text color`,value:`#007eb1`,palette:i.colors,portalContainer:null,onChange:s()}},m={play:async({args:e,canvas:t,userEvent:n})=>{await n.click(t.getByRole(`button`,{name:/^Text color: #007eb1/})),await l(await t.findByRole(`dialog`,{name:`Text color`})).toBeInTheDocument();let r=t.getByRole(`textbox`,{name:`Hex`});await n.clear(r),await n.type(r,`#d0220b{Enter}`),await l(e.onChange).toHaveBeenLastCalledWith(`#d0220b`)}},h={args:{value:`#000000`}},g={args:{value:`#8a1538`,palette:[`#8a1538`,`#005b96`,`#2e8540`,`#f29f05`,`#1f2328`,`#ffffff`]}},_={args:{disabled:!0}},m.parameters={...m.parameters,docs:{...m.parameters?.docs,source:{originalSource:`{
  play: async ({
    args,
    canvas,
    userEvent
  }) => {
    await userEvent.click(canvas.getByRole('button', {
      name: /^Text color: #007eb1/
    }));
    // Its popover fades in: in the page, before it's visible.
    await expect(await canvas.findByRole('dialog', {
      name: 'Text color'
    })).toBeInTheDocument();
    const hex = canvas.getByRole('textbox', {
      name: 'Hex'
    });
    await userEvent.clear(hex);
    await userEvent.type(hex, '#d0220b{Enter}');
    await expect(args.onChange).toHaveBeenLastCalledWith('#d0220b');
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
    disabled: true
  }
}`,..._.parameters?.docs?.source}}},v=[`Default`,`StartingFromBlack`,`CustomSitePalette`,`Disabled`]})))()}y();export{g as CustomSitePalette,m as Default,_ as Disabled,h as StartingFromBlack,v as __namedExportsOrder,p as default};