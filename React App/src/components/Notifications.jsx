import React,{useState} from "react";
import {Link} from "react-router-dom";
import {ArrowRight,Bell,Check,HandHeart,Settings,ShoppingBag} from "lucide-react";
import {AccountPage} from "./AccountUI";
import {useNotifications} from "../context-api/NotificationsContext";
import "./AccountSettings.css";
import "./SponsoredAccess.css";

const dateFormat=new Intl.DateTimeFormat("en-CA",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"});
const PAGE_SIZE=12;
function NotificationRow({item}){
  const {markRead,markUnread,canMark}=useNotifications();
  const Icon=item.kind==="order"?ShoppingBag:HandHeart;
  return <article className={`kfa-notification-row ${item.read?"":"kfa-notification-unread"}`}>
    <div className={`kfa-notification-icon ${item.kind==="sponsor"?"kfa-notification-gold":""}`}><Icon size={22} strokeWidth={1.7} aria-hidden="true"/></div>
    <div className="kfa-notification-content">
      <div className="kfa-notification-title"><h2>{item.title}</h2>{!item.read&&<span className="kfa-notification-dot" aria-label="Unread"/>}</div>
      <p>{item.message}</p>
      <div className="kfa-notification-actions">
        <span>{item.timestamp?dateFormat.format(new Date(item.timestamp)):"Date not recorded"}</span>
        <Link to={item.to} onClick={()=>{if(canMark)markRead(item.id);}} className="kfa-account-link">{item.action} <ArrowRight size={14} aria-hidden="true"/></Link>
      </div>
    </div>
    <button type="button" className="kfa-notification-read-button" disabled={!canMark} onClick={()=>item.read?markUnread(item.id):markRead(item.id)}
      aria-label={`${item.read?"Mark unread":"Mark read"}: ${item.title}`} title={item.read?"Mark unread":"Mark read"}>{item.read?<span>Mark unread</span>:<><Check size={16} aria-hidden="true"/><span>Mark read</span></>}</button>
  </article>;
}
export default function Notifications(){
  const {items,unreadCount,markAllRead,activityLoading,activityError,mutationError,saving,canMark,retryActivity}=useNotifications();
  const [filter,setFilter]=useState("all");
  const [limit,setLimit]=useState(PAGE_SIZE);
  const visible=filter==="unread"?items.filter(item=>!item.read):items;
  const note="Order and sponsored access updates, notification preferences and read/unread status are saved to your account. No emails or push alerts are sent.";
  return <AccountPage title="Notifications" description="Stay up to date with your demo activity." deviceNote={note}>
    {activityLoading&&<p className="kfa-sponsor-sync" role="status">Loading account activity…</p>}
    {activityError&&<div className="kfa-sponsor-sync" role="alert"><span>{activityError}</span><button type="button" onClick={retryActivity}>Retry</button></div>}
    {mutationError&&<div role="alert" className="kfa-settings-sync">{mutationError}<button type="button" onClick={retryActivity}>Retry</button></div>}
    {saving&&<p role="status" className="kfa-settings-sync">Saving notification status…</p>}
    <div className="kfa-inbox-toolbar">
      <div className="kfa-library-filters kfa-inbox-filters" role="group" aria-label="Filter notifications">
        {[{value:"all",label:"All",count:items.length},{value:"unread",label:"Unread",count:unreadCount}].map(option=>
          <button type="button" key={option.value} aria-pressed={filter===option.value} className={filter===option.value?"kfa-library-filter-active":""} onClick={()=>{setFilter(option.value);setLimit(PAGE_SIZE);}}>
            {option.label} {!activityLoading&&!activityError&&<span>{option.count}</span>}
          </button>)}
      </div>
      <button type="button" className="kfa-account-link kfa-inbox-mark-all" disabled={!unreadCount||!canMark} onClick={markAllRead}>Mark all as read</button>
    </div>
    {visible.length ? <div className="kfa-notification-list">
      {visible.slice(0,limit).map(item=><NotificationRow key={item.id} item={item}/>)}
      {limit<visible.length&&<button type="button" className="kfa-settings-reset" onClick={()=>setLimit(previous=>previous+PAGE_SIZE)}>Show more notifications</button>}
    </div>:!activityLoading&&!activityError?<section className="kfa-account-empty"><div className="kfa-account-empty-icon"><Bell size={28} strokeWidth={1.6} aria-hidden="true"/></div>
      <h2>{filter==="unread"?"You're all caught up":"No notifications yet"}</h2>
      <p>{filter==="unread"?"There are no unread notifications in your inbox.":"Complete a demo checkout or sponsored access request to see activity here. Check your notification settings if updates are hidden."}</p>
      <Link to="/settings" className="kfa-commerce-primary"><Settings size={17} aria-hidden="true"/> Notification settings</Link></section>:null}
    <Link to="/settings" className="kfa-account-link kfa-inbox-settings"><Settings size={16} aria-hidden="true"/> Manage notification preferences</Link>
  </AccountPage>;
}
