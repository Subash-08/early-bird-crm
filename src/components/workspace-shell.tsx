"use client";
import { usePathname } from "next/navigation";
import { CrmApp } from "./crm-app";
import { workspaceViews, type View } from "@/lib/workspace-access";

/** A persistent layout instance keeps navigation and sidebar state across route changes. */
export function WorkspaceShell() {
 const pathname=usePathname();
 const section=pathname.split("/")[1] as View;
 const view=workspaceViews.includes(section)?section:"dashboard";
 let customerId=view==="customers"?pathname.split("/")[2]||"":"";
 try{customerId=decodeURIComponent(customerId);}catch{/* The data layer handles invalid IDs. */}
 return <CrmApp initialView={view} customerId={customerId}/>;
}
