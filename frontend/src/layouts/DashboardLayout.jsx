import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";

function DashboardLayout({ children }) {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <div className={isSidebarCollapsed ? "app-layout sidebar-collapsed" : "app-layout"}>
      <Sidebar isCollapsed={isSidebarCollapsed} />

      <div className="main-area">
        <Navbar
          isSidebarCollapsed={isSidebarCollapsed}
          onToggleSidebar={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        />
        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}

export default DashboardLayout;
