import "./globals.css"; import {Inter} from "next/font/google"; import {ThemeProvider} from "next-themes"; import {I18nProvider} from "@/lib/i18n";
const inter=Inter({subsets:["latin","greek"]});
export const metadata={title:"HUA Assess",description:"Ακαδημαϊκό πρωτότυπο αξιολόγησης Wireshark"};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="el" suppressHydrationWarning><body className={inter.className}><ThemeProvider attribute="class" defaultTheme="light" enableSystem><I18nProvider>{children}</I18nProvider></ThemeProvider></body></html>}
