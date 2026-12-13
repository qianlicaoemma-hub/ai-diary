import type {Metadata,Viewport} from 'next';
import './globals.css';
import "./quiet.css";
export const metadata:Metadata={title:'日常 · 留下一点日常',description:'用几句话记下今天，把日常、心情和待办慢慢整理好。免登录，记录保存在自己的浏览器。',robots:{index:true,follow:true},icons:{icon:'/icon.svg'},appleWebApp:{capable:true,title:'日常',statusBarStyle:'default'}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#f7f6fb'};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="zh-CN"><body>{children}</body></html>;}
