import { Outlet } from "react-router-dom";
import Navbar from "../components/common/Navbar";
import Footer from "../components/common/Footer";
import ScrollToTop from "../components/common/ScrollToTop";

const PublicLayout = () => {
  return (
    <div className="min-h-screen bg-[#FFFFF3] text-black">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <ScrollToTop />

      <Navbar />

      <div id="main-content" tabIndex={-1}><Outlet /></div>

      <Footer />
    </div>
  );
};

export default PublicLayout;