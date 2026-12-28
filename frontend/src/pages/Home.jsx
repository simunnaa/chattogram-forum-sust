import AboutPreview from "../components/home/AboutPreview";
import AdvisorPreview from "../components/home/AdvisorPreview";
import CommitteePreview from "../components/home/CommitteePreview";
import ContactCTA from "../components/home/ContactCTA";
import EventsNoticesPreview from "../components/home/EventsNoticesPreview";
import GalleryPreview from "../components/home/GalleryPreview";
import Hero from "../components/home/Hero";
import RecentActivities from "../components/home/RecentActivities";
import SponsorsSection from "../components/home/SponsorsSection";

import { usePublicRecord } from "../hooks/usePublicData";
import { PageState, DemoNotice } from "../components/common/PublicUi";

const Home = () => {
  const { data, loading, error, retry } = usePublicRecord("/home-summary");
  if (loading || error) return <PageState title="Chattogram Forum, SUST" loading={loading} error={error} onRetry={retry} />;
  const summary = data || {};
  return <main>
    <DemoNotice show={summary.demoData} />
    <Hero heroSlides={summary.heroSlides || []} />
    <AboutPreview />
    <EventsNoticesPreview eventsNotices={summary.eventsNotices || []} />
    <CommitteePreview currentCommittee={summary.currentCommittee} />
    <AdvisorPreview advisors={summary.advisors || []} />
    <RecentActivities eventsNotices={summary.eventsNotices || []} />
    <GalleryPreview galleryData={summary.gallery || []} />
    <SponsorsSection sponsors={summary.sponsors || []} />
    <ContactCTA />
  </main>;
};
export default Home;
