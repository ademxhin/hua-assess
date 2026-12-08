export const wiresharkSource = "https://gaia.cs.umass.edu/kurose_ross/wireshark.php";
export const traceArchive = "https://www-net.cs.umass.edu/wireshark-labs/wireshark-traces-9e.zip";
export const wiresharkCredit = "© 2005–2025 J. F. Kurose and K. W. Ross. All rights reserved.";
export const maxAssessmentQuestions = 40;
const pdfBase = "https://www-net.cs.umass.edu/wireshark-labs/Wireshark_";

// Each pair gives a PDF page and the number of consecutively numbered questions
// that begin on it. Chapter headings and setup steps are not question entries.
type PageRun = readonly [page: number, count: number];
const labs: ReadonlyArray<{
  slug: string; title: string; titleEl: string; file: string;
  version?: string; pages: readonly PageRun[];
}> = [
  {slug: "intro", title: "Getting Started", titleEl: "Εισαγωγή στο Wireshark", file: "Intro_v9.0", pages: [[10, 4], [11, 2]]},
  {slug: "http", title: "HTTP", titleEl: "HTTP", file: "HTTP_v9.0", pages: [[4, 7], [5, 4], [6, 4], [7, 4]]},
  {slug: "dns", title: "DNS", titleEl: "DNS", file: "DNS_v9", pages: [[4, 4], [6, 7], [7, 7]]},
  {slug: "tcp", title: "TCP", titleEl: "TCP", file: "TCP_v9", pages: [[5, 2], [6, 4], [7, 5], [8, 3]]},
  {slug: "udp", title: "UDP", titleEl: "UDP", file: "UDP_v9", pages: [[2, 1], [3, 6]]},
  {slug: "ip", title: "IP", titleEl: "IP", file: "IP_v9", pages: [[4, 6], [5, 6], [6, 7], [7, 7]]},
  {slug: "nat", title: "NAT", titleEl: "NAT", file: "NAT_v9", pages: [[2, 1], [3, 9], [4, 1]]},
  {slug: "dhcp", title: "DHCP", titleEl: "DHCP", file: "DHCP_v9", pages: [[4, 10], [5, 9]]},
  {slug: "icmp", title: "ICMP", titleEl: "ICMP", file: "ICMP_v8.0", version: "8.0", pages: [[5, 4], [8, 6]]},
  {slug: "ethernet-arp", title: "Ethernet and ARP", titleEl: "Ethernet και ARP", file: "Ethernet_ARP_v9", pages: [[3, 2], [4, 7], [5, 2], [6, 3], [7, 7]]},
  {slug: "wifi-basic", title: "802.11 Wi-Fi Basic", titleEl: "Βασικές αρχές 802.11 Wi-Fi", file: "802.11_v9", pages: [[4, 6], [5, 4], [6, 8]]},
  {slug: "wifi-radio", title: "Wi-Fi Radio", titleEl: "Ραδιοζεύξη Wi-Fi", file: "WiFi_Radio_v9", pages: [[2, 14]]},
  {slug: "5g-radio", title: "5G Radio", titleEl: "Ραδιοζεύξη 5G", file: "5G_Radio_v9", pages: [[4, 4], [5, 5]]},
  {slug: "5g-joining", title: "5G Finding and Joining", titleEl: "Εντοπισμός και σύνδεση σε 5G", file: "5G_Finding_Joining_v9", pages: [[3, 9], [6, 4], [7, 3], [8, 3], [9, 2]]},
  {slug: "tls", title: "TLS", titleEl: "TLS", file: "TLS_v9", pages: [[4, 7], [5, 7], [6, 5], [7, 5]]},
];

export type SourceQuestion = {id: string; number: number; page: number; href: string};

const labCodes: Record<string, number> = {
  intro: 1, http: 2, dns: 3, tcp: 4, udp: 5, ip: 6, nat: 7, dhcp: 8, icmp: 9,
  "ethernet-arp": 10, "wifi-basic": 11, "wifi-radio": 12, "5g-radio": 13, "5g-joining": 14, tls: 15,
};

export const wiresharkLabs = labs.map(({slug, title, titleEl, file, version = "9.0", pages}) => {
  const pdf = `${pdfBase}${file}.pdf`;
  let number = 0;
  const questions = pages.flatMap(([page, count]) => Array.from({length: count}, (): SourceQuestion => {
    number += 1;
    // The reserved UUID namespace uses the stable lab code and original number.
    const code = labCodes[slug];
    const id = `550c1ea5-1aba-4752-a000-${code.toString(16).padStart(6, "0")}${number.toString(16).padStart(6, "0")}`;
    return {id, number, page, href: `${pdf}#page=${page}`};
  }));
  return {slug, title, titleEl, version, pdf, questions};
});

export const wiresharkQuestionCount = wiresharkLabs.reduce((total, lab) => total + lab.questions.length, 0);
