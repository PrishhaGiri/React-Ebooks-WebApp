import React,{useEffect,useState} from "react";
import {Bell,BookOpen,CheckCircle2,Moon,Sun,ShieldCheck} from "lucide-react";
import {AccountPage} from "./AccountUI";
import {usePreferences,DEFAULT_PREFERENCES,READER_FONT_SIZES,READER_RATES} from "../context-api/PreferencesContext";
import "./AccountSettings.css";

const same=(a,b)=>Object.keys(DEFAULT_PREFERENCES).every(key=>a[key]===b[key]);
const themes=[
  {value:"light",label:"Light",Icon:Sun},
  {value:"sepia",label:"Sepia",Icon:BookOpen},
  {value:"dark",label:"Dark",Icon:Moon},
];

export default function AccountSettings(){
  const {preferences,savePreferences,ready,loading,saving,error,saveError,conflict,reload}=usePreferences();
  const [draft,setDraft]=useState(preferences);
  const [notice,setNotice]=useState("");
  useEffect(()=>setDraft(preferences),[preferences]);
  useEffect(()=>{reload();},[reload]);

  function setField(key,value){
    setDraft(previous=>({...previous,[key]:value}));
    setNotice("");
  }
  async function submit(event){
    event.preventDefault();
    if(!ready||saving||conflict)return;
    setNotice("");
    if(await savePreferences(draft))setNotice("Preferences saved to your account.");
  }

  const deviceNote="Reading defaults and notification preferences are saved to your account. Individual reader display adjustments remain on this device.";
  const disabled=!ready||loading||saving||conflict;


  return <AccountPage title="Account Settings" description="Personalize your reading experience and notifications." deviceNote={deviceNote}>
    {loading&&<p className="kfa-settings-sync" role="status">Loading your preferences…</p>}
    {error&&<div className="kfa-settings-sync" role="alert"><span>{error}</span><button type="button" onClick={reload}>Retry</button></div>}
    <form className="kfa-settings-form" onSubmit={submit}>
      <fieldset disabled={disabled} className="kfa-settings-fieldset">
      <section className="kfa-settings-panel" aria-labelledby="reading-preferences-heading">
        <div className="kfa-settings-section-heading"><BookOpen size={22} strokeWidth={1.7} aria-hidden="true"/><h2 id="reading-preferences-heading">Reading preferences</h2></div>
        <p className="kfa-settings-description">Default choices for text e-books without device-specific overrides. Existing book display choices and bookmarks are preserved. PDF zoom is managed in its own reader.</p>
        <div className="kfa-settings-label" id="reader-theme-heading">Reading theme</div>
        <div role="group" aria-labelledby="reader-theme-heading" className="kfa-settings-themes">
          {themes.map(({value,label,Icon})=><button key={value} type="button" className={`kfa-theme-option ${draft.theme===value?"kfa-theme-selected":""}`} aria-label={label} aria-pressed={draft.theme===value} onClick={()=>setField("theme",value)}>
            <span className={`kfa-theme-swatch kfa-theme-${value}`}><Icon size={20} strokeWidth={1.6} aria-hidden="true"/><span>Aa</span></span>
            <span>{label}</span>
          </button>)}
        </div>
        <div className="kfa-settings-fields">
          <label>Text size<select aria-label="Text size" value={draft.fontSize} onChange={e=>setField("fontSize",Number(e.target.value))}>
            {READER_FONT_SIZES.map(size=><option value={size} key={size}>{size} px</option>)}
          </select></label>
          <label>Read-aloud speed<select aria-label="Read-aloud speed" value={draft.rate} onChange={e=>setField("rate",Number(e.target.value))}>
            {READER_RATES.map(rate=><option value={rate} key={rate}>{rate}×</option>)}
          </select></label>
        </div>
      </section>
      <section className="kfa-settings-panel" aria-labelledby="notification-preferences-heading">
        <div className="kfa-settings-section-heading"><Bell size={22} strokeWidth={1.7} aria-hidden="true"/><h2 id="notification-preferences-heading">In-app notifications</h2></div>
        <p className="kfa-settings-description">Choose which demo activity appears in your notification inbox. No emails or push notifications are sent.</p>
        <label className="kfa-settings-toggle">
          <span><strong>Order updates</strong><span>Completed demo checkout receipts.</span></span>
          <input type="checkbox" checked={draft.notifyOrders} onChange={e=>setField("notifyOrders",e.target.checked)}/>
        </label>
        <label className="kfa-settings-toggle">
          <span><strong>Sponsored access updates</strong><span>Demo request submissions, withdrawals and simulated review decisions.</span></span>
          <input type="checkbox" checked={draft.notifySponsored} onChange={e=>setField("notifySponsored",e.target.checked)}/>
        </label>
      </section>
      <section className="kfa-settings-account-note">
        <ShieldCheck size={21} aria-hidden="true"/>
        <div><strong>Account privacy</strong><p>These settings do not modify your login credentials or personal information. Account name, email and password management require a future backend integration.</p></div>
      </section>
      </fieldset>
      {saveError&&<div className="kfa-settings-sync" role="alert"><span>{saveError}</span>{conflict&&<button type="button" onClick={()=>{setNotice("");reload();}}>Reload saved settings</button>}</div>}
      <div className="kfa-settings-save-row">
        <button type="button" className="kfa-settings-reset" disabled={disabled||same(draft,DEFAULT_PREFERENCES)} onClick={()=>{setDraft({...DEFAULT_PREFERENCES});setNotice("");}}>Reset defaults</button>
        <span role="status" className="kfa-settings-saved">{notice&&<><CheckCircle2 size={15} aria-hidden="true"/>{notice}</>}</span>
        <button type="submit" className="kfa-commerce-primary" disabled={disabled||same(draft,preferences)}>{saving?"Saving…":"Save changes"}</button>
      </div>
    </form>
  </AccountPage>;
}
