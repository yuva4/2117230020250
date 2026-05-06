const { getTopPriorityNotifications } = require("../services/priorityInbox");

const run = async () => {
  try {
    const top10 = await getTopPriorityNotifications(10);
    
    return top10;
  } catch (_error) {
   
    return [];
  }
};

run();
