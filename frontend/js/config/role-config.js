const roleConfig = {
  admin: {
    title: "Operations overview",
    subtitle: "Monitor requests and coordinate field response.",
    links: [
      ["overview", "grid-1x2", "Overview"],
      ["complaints", "clipboard2-pulse", "Complaints"],
      ["employees", "people", "Employees"],
      ["customers", "person-lines-fill", "Customers"],
      ["repairs", "tools", "Repair records"],
    ],
  },
  customer: {
    title: "My service dashboard",
    subtitle: "Report a power issue and follow its progress.",
    links: [
      ["overview", "grid-1x2", "Overview"],
      ["complaints", "clipboard2-pulse", "My complaints"],
      ["profile", "person-circle", "My account"],
    ],
  },
  lineman: {
    title: "Field work overview",
    subtitle: "Review assigned requests and record completed repairs.",
    links: [
      ["overview", "grid-1x2", "Overview"],
      ["complaints", "clipboard2-pulse", "Assigned complaints"],
    ],
  },
};