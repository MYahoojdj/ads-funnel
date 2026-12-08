import "../mobile.css";

export const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4";
export const label = "grid min-w-0 gap-1.5 text-sm font-semibold text-slate-800";
export const input = "min-h-11 w-full min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-base sm:min-h-9 sm:text-sm focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/25";
const control = "inline-flex min-h-11 min-w-0 items-center justify-center rounded-xl px-2.5 py-2 text-center text-sm font-semibold [overflow-wrap:anywhere] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9 sm:rounded-lg sm:px-3";
export const button = control + " border border-slate-300 bg-white text-slate-800 hover:bg-slate-50";
export const iconButton = button + " size-11 shrink-0 !p-0 sm:size-9";
export const menuItem = "flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-start text-sm font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-9";
export const dangerMenuItem = menuItem + " !text-red-800 hover:!bg-red-50";
export const primaryButton = control + " bg-teal-700 text-white shadow-sm hover:bg-teal-800";
export const dangerButton = control + " border border-red-300 bg-white text-red-800 hover:bg-red-50";
export const disclosure = "admin-disclosure flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-700";
