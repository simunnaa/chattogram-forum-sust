const models = require('../models');
const { ok } = require('../lib/errors');
const { serializeMany, statusCondition } = require('../services/resources');
function summaries(config) {
  return {
    home: async (_req, res) => {
      const [members, alumni, committees, events, activities, advisorCount, settings, advisors, eventsNotices, gallery, sponsors, heroSlides] = await Promise.all([
        models.Member.countDocuments({ active: true }), models.Alumni.countDocuments({ status: 'approved', active: true }), models.Committee.countDocuments({ active: true }),
        models.EventNoticeActivity.countDocuments({ published: true, type: 'event' }), models.EventNoticeActivity.countDocuments({ published: true, type: 'activity' }), models.Advisor.countDocuments({ active: true }),
        models.SiteSettings.findById('site').lean(), models.Advisor.find({ active: true }).sort({ order: 1 }).limit(4).lean(),
        Promise.all([
          models.EventNoticeActivity.find({ published: true, type: 'event', $and: [statusCondition('upcoming')] }).sort({ featured: -1, date: 1, _id: 1 }).limit(4).lean(),
          models.EventNoticeActivity.find({ published: true, type: 'event', $and: [statusCondition('past')] }).sort({ date: -1, _id: -1 }).limit(2).lean(),
          models.EventNoticeActivity.find({ published: true, type: 'notice' }).sort({ date: -1, _id: -1 }).limit(4).lean(),
          models.EventNoticeActivity.find({ published: true, type: 'activity' }).sort({ date: -1, _id: -1 }).limit(4).lean(),
        ]).then(lists => lists.flat()),
        models.GalleryItem.find({ active: true }).sort({ date: -1, _id: -1 }).limit(8).lean(), models.Sponsor.find({ active: true }).sort({ order: 1 }).limit(30).lean(),
        models.HeroSlide.find({ active: true }).sort({ order: 1 }).limit(30).lean(),
      ]);
      const current = settings?.currentCommitteeId ? await models.Committee.findOne({ _id: settings.currentCommitteeId, active: true }).lean() : null;
      const lists = await Promise.all([
        serializeMany('advisors', advisors, { config }), serializeMany('events-notices', eventsNotices, { config }), serializeMany('gallery', gallery, { config }),
        serializeMany('sponsors', sponsors, { config }), serializeMany('hero-slides', heroSlides, { config }), serializeMany('committees', current ? [current] : [], { config }),
      ]);
      const demoData = [advisors, eventsNotices, gallery, sponsors, heroSlides, current ? [current] : []].some(list => list.some(record => record.isDemo));
      ok(res, { stats: { members, alumni, committees, events, activities, advisors: advisorCount }, currentCommittee: lists[5][0] || null, advisors: lists[0], eventsNotices: lists[1], gallery: lists[2], sponsors: lists[3], heroSlides: lists[4], demoData }, { demoData });
    },
    dashboard: async (_req, res) => {
      const entries = [
        ['members', models.Member, {}], ['advisors', models.Advisor, {}], ['committees', models.Committee, {}], ['eventsNotices', models.EventNoticeActivity, {}],
        ['events', models.EventNoticeActivity, { type: 'event' }], ['notices', models.EventNoticeActivity, { type: 'notice' }], ['activities', models.EventNoticeActivity, { type: 'activity' }],
        ['alumni', models.Alumni, { status: 'approved' }], ['pendingAlumni', models.Alumni, { status: 'pending' }], ['pendingMembers', models.MemberApplication, { status: 'pending' }],
        ['memberApplications', models.MemberApplication, {}], ['gallery', models.GalleryItem, {}], ['sponsors', models.Sponsor, {}], ['heroSlides', models.HeroSlide, {}],
        ['unreadContacts', models.ContactMessage, { isRead: false }], ['totalContacts', models.ContactMessage, {}],
      ];
      const values = await Promise.all(entries.map(([, model, filter]) => model.countDocuments(filter)));
      const counts = Object.fromEntries(entries.map(([key], i) => [key, values[i]]));
      counts.pendingMemberApplications = counts.pendingMembers;
      const [memberApplications, alumniApplications, contacts] = await Promise.all([
        models.MemberApplication.find({ status: 'pending' }).sort({ submittedAt: -1 }).limit(5).lean(), models.Alumni.find({ status: 'pending' }).sort({ submittedAt: -1 }).limit(5).lean(),
        models.ContactMessage.find().sort({ createdAt: -1 }).limit(5).lean(),
      ]);
      const recentApplications = [
        ...memberApplications.map(record => ({ id: String(record._id), name: record.name, type: 'member', status: record.status, submittedAt: record.submittedAt })),
        ...alumniApplications.map(record => ({ id: String(record._id), name: record.name, type: 'alumni', status: record.status, submittedAt: record.submittedAt })),
      ].sort((a, b) => b.submittedAt - a.submittedAt).slice(0, 8);
      const recentContacts = contacts.map(record => ({ id: String(record._id), name: record.name, subject: record.subject, isRead: record.isRead, createdAt: record.createdAt }));
      ok(res, { counts, recentApplications, recentContacts });
    },
  };
}
module.exports = { summaries };
