const text = (name, label, options = {}) => ({ name, label, maxLength: 120, ...options });
const checkbox = (name, label, defaultValue = false) => ({ name, label, type: "checkbox", defaultValue });
const image = (name = "image", label = "Photo") => ({ name, label, type: "image" });
const order = { name: "order", label: "Display order", type: "number", min: 0, defaultValue: 0 };
const active = checkbox("active", "Active / visible on the public website", true);
const gender = { name: "gender", label: "Gender", type: "select", required: true, options: [["male", "Male"], ["female", "Female"], ["other", "Other"], ["prefer-not-to-say", "Prefer not to say"]] };
const identity = [text("name", "Full name", { required: true }), gender, text("department", "Department", { required: true }), text("session", "Academic session", { required: true, placeholder: "2022-23", maxLength: 12, pattern: "[0-9]{4}[-–—]([0-9]{2}|[0-9]{4})", help: "Use an academic session, for example 2022-23." })];
const contacts = [text("email", "Email address", { type: "email", maxLength: 254 }), text("phone", "Phone number", { type: "tel", maxLength: 30 }), text("facebook", "Facebook URL", { type: "url", maxLength: 1000 })];
const visibility = [checkbox("showEmail", "Publish email address (with the person's consent)"), checkbox("showPhone", "Publish phone number (with the person's consent)")];
const committee = { name: "committeeId", label: "Executive committee", type: "committee", required: true };

export const committeeMemberFields = [
  ...identity,
  text("position", "Committee position", { required: true, placeholder: "President, General Secretary, …" }),
  image(), ...contacts, ...visibility, order,
];

export const resources = {
  members: {
    title: "Members", singular: "member", description: "Manage approved member profiles. Review new membership applications in the separate application queue.",
    fields: [...identity, text("college", "College", { required: true }), text("upazila", "Upazila", { required: true }), image(), ...contacts, ...visibility, active],
    columns: [["department", "Department"], ["session", "Session"], ["upazila", "Upazila"]],
  },
  advisors: {
    title: "Advisors", singular: "advisor", description: "Update advisor profiles and choose their public display order.",
    fields: [text("name", "Full name", { required: true }), text("designation", "Designation", { required: true }), text("department", "Department"), text("organization", "Organization"), text("bio", "Biography", { type: "textarea", maxLength: 4000 }), image(), ...contacts, text("linkedin", "LinkedIn URL", { type: "url", maxLength: 1000 }), ...visibility, order, active],
    columns: [["designation", "Designation"], ["department", "Department"], ["order", "Order"]],
  },
  committees: {
    title: "Executive committees", singular: "committee", description: "Keep each committee's history, assignments and content together. Open a committee to manage its members.",
    fields: [{ name: "number", label: "Committee number", type: "number", min: 1, max: 9999, required: true, help: "The public name is generated automatically, such as 11th Executive Committee." }, text("term", "Tenure", { required: true, placeholder: "2026-2027" }), { name: "startDate", label: "Start date", type: "date" }, { name: "endDate", label: "End date", type: "date" }, text("description", "Description", { type: "textarea", maxLength: 4000 }), active],
    columns: [["term", "Tenure"], ["number", "Number"], ["members", "Members"]],
  },
  "events-notices": {
    title: "Events, notices & activities", singular: "content item", description: "Every item belongs to an executive committee. Publish an item to make it visible on the public website.",
    fields: [{ name: "type", label: "Content type", type: "select", required: true, defaultValue: "event", options: [["event", "Event"], ["notice", "Notice"], ["activity", "Activity"]] }, text("title", "Title", { required: true, maxLength: 200 }), committee, text("description", "Description", { required: true, type: "textarea", maxLength: 12000 }), { name: "date", label: "Date (Bangladesh time)", type: "date", required: true }, { name: "time", label: "Time (Bangladesh time)", type: "time" }, text("location", "Location"), text("category", "Category", { maxLength: 100 }), image("image", "Cover image"), checkbox("featured", "Feature this item"), checkbox("important", "Mark as important"), checkbox("published", "Published", false)],
    columns: [["type", "Type"], ["date", "Date"], ["committeeName", "Committee"]],
  },
  alumni: {
    title: "Alumni directory", singular: "alumnus", description: "Manage approved alumni profiles. New public submissions stay private until reviewed in Alumni applications.",
    fields: [...identity, text("profession", "Profession", { required: true }), text("organization", "Organization"), text("country", "Country", { defaultValue: "Bangladesh", required: true }), text("city", "City"), image(), ...contacts.map((field) => field.name === "email" ? { ...field, required: true } : field), text("linkedin", "LinkedIn URL", { type: "url", maxLength: 1000 }), text("bio", "Biography", { type: "textarea", maxLength: 2000 }), ...visibility, active],
    columns: [["department", "Department"], ["session", "Session"], ["profession", "Profession"]],
  },
  gallery: {
    title: "Gallery", singular: "gallery item", description: "Add photographs and their context. Inactive items are hidden from the gallery and Home.",
    fields: [text("title", "Title", { required: true, maxLength: 200 }), text("description", "Description", { type: "textarea", maxLength: 4000 }), text("category", "Category", { required: true, maxLength: 100 }), { name: "date", label: "Date", type: "date", required: true }, { ...committee, required: false }, { ...image(), required: true }, active],
    columns: [["category", "Category"], ["date", "Date"], ["committeeName", "Committee"]],
  },
  sponsors: {
    title: "Sponsors", singular: "sponsor", description: "Recognize the people and organizations supporting the Forum on the Home page.",
    fields: [text("personName", "Representative name"), image("personImage", "Representative photo"), text("companyName", "Company name", { required: true }), image("companyLogo", "Company logo"), text("position", "Representative position"), text("type", "Sponsor type", { placeholder: "Gold Sponsor, Community Partner, …", maxLength: 100 }), text("email", "Email address", { type: "email" }), text("website", "Website URL", { type: "url", maxLength: 1000 }), order, active],
    columns: [["personName", "Representative"], ["type", "Sponsor type"], ["order", "Order"]],
  },
  "hero-slides": {
    title: "Hero slideshow", singular: "slide", description: "Choose the images and captions shown in the Home slideshow. Lower display-order numbers appear first.",
    fields: [text("name", "Slide title", { required: true }), text("location", "Location"), { ...image("image", "Slide image"), required: true }, order, active],
    columns: [["location", "Location"], ["order", "Order"]],
  },
};
