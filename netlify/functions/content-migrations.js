export function restoreMissingExperience(content, defaults) {
  const experience = Array.isArray(content.experience) ? content.experience : [];
  const previousDescriptions = {
    barqata: 'Building technology that connects clean energy, IoT-enabled irrigation, cold storage, and digital market access for smallholder farmers.',
    airtel: 'Supported enterprise IT operations and built Python automation for Excel reporting, ticket analysis, and user lookup workflows.',
    'strathmore-labs': 'Troubleshoot lab hardware, software, and operating systems; provide first-line user support and help keep teaching labs ready.',
    'future-interns': 'Cleaned and analysed sales, churn, and bank marketing datasets with Python, SQL, Excel, and Power BI.'
  };
  const existingIds = new Set(experience.map(item => item.id));
  const refreshedExperience = experience.map(item => {
    const updated = defaults.experience.find(entry => entry.id === item.id);
    return updated && item.description === previousDescriptions[item.id] ? updated : item;
  });
  return {
    ...content,
    experience: [...refreshedExperience, ...defaults.experience.filter(item => !existingIds.has(item.id))]
  };
}
