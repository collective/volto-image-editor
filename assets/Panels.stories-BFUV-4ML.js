import{n as e}from"./rolldown-runtime-Dxh6kD9_.js";import{g as t,n}from"./iframe-BOoa_ELv.js";import{a as r,n as i}from"./styles-BdAyO4__.js";import{c as a,i as o,n as s,r as c,s as l,t as u}from"./Toolbar-BNago8kv.js";import{i as d,s as f}from"./fixtures-DZyJfip0.js";import{r as p,t as m}from"./test-CyDwqjgh.js";function h(){let[e,t]=(0,g.useState)(d),[n,r]=(0,g.useState)(`title`);return(0,_.jsx)(`div`,{className:`ie-editor`,style:{width:300,border:`1px solid var(--ie-border)`,borderRadius:6},children:(0,_.jsx)(l,{layers:e,selection:n,resolveUrl:e=>e,onSelect:r,onToggle:(e,n)=>t(t=>t.map(t=>t.id===e?{...t,...n}:t)),onReorder:(e,n)=>{t(t=>{let r=t.findIndex(t=>t.id===e);if(r<0)return t;let i=t.length-1,a=typeof n==`number`?Math.max(0,Math.min(i,n)):n===`up`?Math.min(i,r+1):Math.max(0,r-1);if(a===r)return t;let o=[...t],[s]=o.splice(r,1);return o.splice(a,0,s),o})}})})}var g,_,v,y,b,x,S,C;function w(){return(w=e((()=>{g=t(),a(),o(),s(),r(),f(),p(),_=n(),v={title:`Image Editor/Panels`,parameters:{layout:`padded`,docs:{description:{component:`The editor's panels, alone: the layers, the properties of the selected layer, and the toolbar. The editor gives them its state; here each story does.`}}}},y={render:()=>(0,_.jsx)(h,{}),play:async({canvas:e,userEvent:t})=>{let n=e.getByRole(`button`,{name:`Move Highlight star up`});await m(n).toBeEnabled(),await t.click(n),await m(e.getAllByRole(`listitem`)[0]).toHaveTextContent(`Highlight star`),await m(e.getByRole(`button`,{name:`Move Highlight star up`})).toBeDisabled()}},b=()=>(0,_.jsx)(`div`,{className:`ie-editor`,style:{width:300,border:`1px solid var(--ie-border)`,borderRadius:6},children:(0,_.jsx)(l,{layers:[],selection:null,resolveUrl:e=>e,onSelect:()=>{},onToggle:()=>{},onReorder:()=>{}})}),x=()=>{let[e,t]=(0,g.useState)({id:`photo`,tool:`wandErase`,tolerance:24,brushSize:20,brushShape:`circle`}),[n,r]=(0,g.useState)({format:`auto`,quality:92}),a={id:`photo`,type:`image`,name:`Portrait`,x:0,y:0,width:600,height:600,src:`data:image/png;base64,AA`,alphaMask:`data:image/png;base64,BB`};return(0,_.jsx)(`div`,{className:`ie-editor`,style:{width:320,border:`1px solid var(--ie-border)`,borderRadius:6},children:(0,_.jsx)(c,{design:{version:1,width:600,height:600,background:null,layers:[a]},layer:a,settings:i,crop:null,maskEdit:e,cropImageRatio:1,output:n,canRemoveBackground:!0,removingBackground:!1,textFieldId:`demo-text`,onLayer:()=>{},onCanvas:()=>{},onFitCanvas:()=>{},onSeal:()=>{},onOutput:r,onStartCrop:()=>{},onCropRatio:()=>{},onApplyCrop:()=>{},onCancelCrop:()=>{},onStartMask:()=>{},onMaskOptions:e=>t(t=>({...t,...e})),onEndMask:()=>{},onRemoveBackground:()=>{},onRestoreBackground:()=>{}})})},S=()=>(0,_.jsx)(`div`,{className:`ie-editor`,style:{padding:`0.5rem`,border:`1px solid var(--ie-border)`,borderRadius:6},children:(0,_.jsx)(u,{tools:{images:!0,siteImages:!0,text:!0,shapes:!0},hasSelection:!0,canUndo:!0,canRedo:!0,canForward:!0,canBackward:!0,canZoomIn:!0,canZoomOut:!0,zoom:.75,saving:!1,busy:!1,onAddImage:()=>{},onAddSiteImage:()=>{},onAddText:()=>{},onAddShape:()=>{},onUndo:()=>{},onRedo:()=>{},onDuplicate:()=>{},onDelete:()=>{},onForward:()=>{},onBackward:()=>{},onZoom:()=>{},onFit:()=>{},onCancel:()=>{},onSave:()=>{}})}),b.__docgenInfo={description:``,methods:[],displayName:`EmptyLayers`},x.__docgenInfo={description:``,methods:[],displayName:`MaskProperties`},S.__docgenInfo={description:``,methods:[],displayName:`EditorToolbar`},y.parameters={...y.parameters,docs:{...y.parameters?.docs,source:{originalSource:`{
  render: () => <LayersReorderingStory />,
  play: async ({
    canvas,
    userEvent
  }) => {
    const up = canvas.getByRole('button', {
      name: 'Move Highlight star up'
    });
    await expect(up).toBeEnabled();
    await userEvent.click(up);
    // On top: the first row, which can't go higher.
    await expect(canvas.getAllByRole('listitem')[0]).toHaveTextContent('Highlight star');
    await expect(canvas.getByRole('button', {
      name: 'Move Highlight star up'
    })).toBeDisabled();
  }
}`,...y.parameters?.docs?.source}}},b.parameters={...b.parameters,docs:{...b.parameters?.docs,source:{originalSource:`() => <div className="ie-editor" style={{
  width: 300,
  border: '1px solid var(--ie-border)',
  borderRadius: 6
}}>
    <LayersPanel layers={[]} selection={null} resolveUrl={s => s} onSelect={() => {}} onToggle={() => {}} onReorder={() => {}} />
  </div>`,...b.parameters?.docs?.source}}},x.parameters={...x.parameters,docs:{...x.parameters?.docs,source:{originalSource:`() => {
  const [session, setSession] = useState<MaskSession>({
    id: 'photo',
    tool: 'wandErase',
    tolerance: 24,
    brushSize: 20,
    brushShape: 'circle'
  });
  const [output, setOutput] = useState<OutputOptions>({
    format: 'auto',
    quality: 92
  });
  const layer: Layer = {
    id: 'photo',
    type: 'image',
    name: 'Portrait',
    x: 0,
    y: 0,
    width: 600,
    height: 600,
    src: 'data:image/png;base64,AA',
    alphaMask: 'data:image/png;base64,BB'
  };
  const design: Design = {
    version: 1,
    width: 600,
    height: 600,
    background: null,
    layers: [layer]
  };
  return <div className="ie-editor" style={{
    width: 320,
    border: '1px solid var(--ie-border)',
    borderRadius: 6
  }}>
      <PropertiesPanel design={design} layer={layer} settings={DEFAULT_SETTINGS} crop={null} maskEdit={session} cropImageRatio={1} output={output} canRemoveBackground removingBackground={false} textFieldId="demo-text" onLayer={() => {}} onCanvas={() => {}} onFitCanvas={() => {}} onSeal={() => {}} onOutput={setOutput} onStartCrop={() => {}} onCropRatio={() => {}} onApplyCrop={() => {}} onCancelCrop={() => {}} onStartMask={() => {}} onMaskOptions={patch => setSession(s => ({
      ...s,
      ...patch
    }))} onEndMask={() => {}} onRemoveBackground={() => {}} onRestoreBackground={() => {}} />
    </div>;
}`,...x.parameters?.docs?.source}}},S.parameters={...S.parameters,docs:{...S.parameters?.docs,source:{originalSource:`() => <div className="ie-editor" style={{
  padding: '0.5rem',
  border: '1px solid var(--ie-border)',
  borderRadius: 6
}}>
    <Toolbar tools={{
    images: true,
    siteImages: true,
    text: true,
    shapes: true
  }} hasSelection canUndo canRedo canForward canBackward canZoomIn canZoomOut zoom={0.75} saving={false} busy={false} onAddImage={() => {}} onAddSiteImage={() => {}} onAddText={() => {}} onAddShape={() => {}} onUndo={() => {}} onRedo={() => {}} onDuplicate={() => {}} onDelete={() => {}} onForward={() => {}} onBackward={() => {}} onZoom={() => {}} onFit={() => {}} onCancel={() => {}} onSave={() => {}} />
  </div>`,...S.parameters?.docs?.source}}},C=[`LayersReordering`,`EmptyLayers`,`MaskProperties`,`EditorToolbar`]})))()}w();export{S as EditorToolbar,b as EmptyLayers,y as LayersReordering,x as MaskProperties,C as __namedExportsOrder,v as default};