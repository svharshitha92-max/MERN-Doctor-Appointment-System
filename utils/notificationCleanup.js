const cron = require('node-cron');
const User = require('../models/userModel');

/**
 * Clean up notifications older than 7 days
 * This function removes notifications from both seen and unseen arrays
 * that are older than 7 days (168 hours)
 */
async function cleanupOldNotifications() {
  try {
    // Only show detailed logs in development mode
    if (process.env.NODE_ENV !== 'production') {
      console.log('=== Starting Notification Cleanup Job ===');
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      console.log(`Cleaning up notifications older than: ${sevenDaysAgo.toISOString()}`);
    }
    
    // Find all users
    const users = await User.find({});
    if (process.env.NODE_ENV !== 'production') {
      console.log(`Found ${users.length} users to process`);
    }
    
    let totalUsersProcessed = 0;
    let totalNotificationsDeleted = 0;
    
    for (const user of users) {
      try {
        let userModified = false;
        let userDeletedCount = 0;
        
        // Clean up seen notifications
        if (user.seenNotifications && user.seenNotifications.length > 0) {
          const originalCount = user.seenNotifications.length;
          user.seenNotifications = user.seenNotifications.filter(notification => {
            const notificationDate = new Date(notification.createdAt || notification.timestamp || new Date());
            return notificationDate >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          });
          const deletedCount = originalCount - user.seenNotifications.length;
          userDeletedCount += deletedCount;
          if (deletedCount > 0 && process.env.NODE_ENV !== 'production') {
            console.log(`  User ${user.name} (${user.email}): Removed ${deletedCount} old seen notifications`);
          }
        }
        
        // Clean up unseen notifications
        if (user.unseenNotifications && user.unseenNotifications.length > 0) {
          const originalCount = user.unseenNotifications.length;
          user.unseenNotifications = user.unseenNotifications.filter(notification => {
            const notificationDate = new Date(notification.createdAt || notification.timestamp || new Date());
            return notificationDate >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
          });
          const deletedCount = originalCount - user.unseenNotifications.length;
          userDeletedCount += deletedCount;
          if (deletedCount > 0 && process.env.NODE_ENV !== 'production') {
            console.log(`  User ${user.name} (${user.email}): Removed ${deletedCount} old unseen notifications`);
          }
        }
        
        // Save user if any notifications were removed
        if (userModified) {
          await user.save();
          totalUsersProcessed++;
          totalNotificationsDeleted += userDeletedCount;
        }
      } catch (userError) {
        console.error(`Error processing user ${user._id}:`, userError);
      }
    }
    
    // Only show detailed logs in development mode
    if (process.env.NODE_ENV !== 'production') {
      console.log(`=== Notification Cleanup Job Complete ===`);
      console.log(`Processed ${totalUsersProcessed} users`);
      console.log(`Deleted ${totalNotificationsDeleted} old notifications`);
      console.log(`========================================\n`);
    }
    
    return {
      success: true,
      usersProcessed: totalUsersProcessed,
      notificationsDeleted: totalNotificationsDeleted
    };
  } catch (error) {
    console.error('Error in notification cleanup job:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Start the notification cleanup service
 * Runs daily at midnight (00:00)
 */
function startNotificationCleanupService() {
  // Only show detailed logs in development mode
  if (process.env.NODE_ENV !== 'production') {
    console.log('\n========================================');
    console.log('Starting Notification Cleanup Service');
    console.log('Schedule: Daily at midnight (00:00)');
    console.log('Retention: 7 days');
    console.log('========================================\n');
  }
  
  // Run immediately on startup for testing
  cleanupOldNotifications()
    .then(result => {
      if (process.env.NODE_ENV !== 'production') {
        console.log('Initial cleanup result:', result);
      }
    })
    .catch(error => {
      console.error('Initial cleanup error:', error);
    });
  
  // Schedule to run daily at midnight
  cron.schedule('0 0 * * *', () => {
    if (process.env.NODE_ENV !== 'production') {
      console.log(`\n[${new Date().toISOString()}] Scheduled notification cleanup job starting...`);
    }
    cleanupOldNotifications()
      .then(result => {
        if (process.env.NODE_ENV !== 'production') {
          console.log('Scheduled cleanup result:', result);
        }
      })
      .catch(error => {
        console.error('Scheduled cleanup error:', error);
      });
  });
  
  if (process.env.NODE_ENV !== 'production') {
    console.log('Notification cleanup service is now active\n');
  }
}

module.exports = {
  cleanupOldNotifications,
  startNotificationCleanupService
};
