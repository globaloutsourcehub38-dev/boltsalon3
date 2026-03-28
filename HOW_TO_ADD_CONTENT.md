# How to Add Services, Packages, and Gallery Images

## 📱 Adding Services

### Method 1: From Dashboard
1. Open your **Business Dashboard**
2. Tap on the **"Catalog"** tab at the top
3. Under **Services** section, tap **"Manage"** button
4. This takes you to the Services Management screen

### Method 2: Direct Navigation
1. From Dashboard, tap the purple **Services** quick action button (top section)
2. Or navigate directly to `/owner/services`

### In Services Management Screen:

**To Add a Service:**
1. Tap the **"+"** (Plus) button in the top-right corner
2. Fill in the form:
   - **Service Image** (Optional):
     - Tap "Choose Image"
     - Select from gallery or take photo
     - Image will be uploaded to cloud storage

   - **Service Name** (Required):
     - Example: "Haircut", "Facial Treatment", "Full Body Massage"

   - **Description** (Optional):
     - Detailed description of the service

   - **Category** (Required):
     - Choose from: haircut, coloring, styling, treatment, facial, massage, nails, waxing, other
     - Scroll horizontally to see all categories

   - **Price** (Required):
     - Enter price in ₹ (Rupees)
     - Example: 500

   - **Duration** (Required):
     - Enter duration in minutes
     - Example: 30, 60, 90

3. Tap **"Save"** in the top-right
4. Service is immediately saved to database
5. Appears in your salon's public listing

**To Edit a Service:**
1. Find the service in the list
2. Tap the **"Edit"** button
3. Modify any fields
4. Change image if needed (new image will replace old one)
5. Tap **"Save"**

**To Delete a Service:**
1. Find the service in the list
2. Tap the **"Delete"** button
3. Confirm deletion
4. Service and its image are removed from database and storage

---

## 📦 Adding Packages (Coming Soon)

Package functionality is currently under development. The database is ready, but the UI is coming in the next update.

**What Packages Will Include:**
- Combine multiple services into a bundle
- Offer discounted pricing
- Set package duration
- Upload package image
- Show savings to customers

**Current Workaround:**
- You can create individual services for now
- Customers can book multiple services separately

---

## 🖼️ Adding Gallery Images

### Method 1: Using Salon Setup/Edit Screen

1. **Edit Your Salon**:
   - From Dashboard, tap the **Settings** icon (top-right)
   - Or tap **"Edit Salon"** from profile menu

2. **Upload Images**:

   **Profile Image:**
   - Tap on the profile image placeholder
   - Select from gallery or camera
   - Image will be cropped to square (1:1 ratio)
   - Saved to `salon-images` bucket

   **Cover Image:**
   - Tap on the cover image placeholder
   - Select from gallery or camera
   - Image will be cropped to 16:9 ratio
   - Saved to `salon-images` bucket

3. **Save Changes**:
   - Tap **"Save Changes"**
   - Images are uploaded to cloud storage
   - URLs saved in database
   - Immediately visible on your public salon page

### Method 2: Gallery Management (Coming Soon)

A dedicated Gallery Management screen is coming where you can:
- Upload multiple gallery images
- Add captions to images
- Reorder images
- Delete images
- Set featured images

**Current Workaround:**
- Use profile and cover images to showcase your salon
- Add service images to show your work
- These images appear in the "Gallery" tab on your salon page

---

## 🎯 Using Your Uploaded Images from Assets Folder

I see you've added 4 images to `assets/images/`:
- WhatsApp_Image_2026-03-27_at_7.52.58_PM_(1).jpeg
- WhatsApp_Image_2026-03-27_at_7.52.58_PM.jpeg
- WhatsApp_Image_2026-03-27_at_7.52.59_PM_(1).jpeg
- WhatsApp_Image_2026-03-27_at_7.52.59_PM.jpeg

### How to Use These Images:

**Option 1: Set as Salon Profile/Cover**
1. Go to **Edit Salon** screen
2. Tap on Profile Image or Cover Image
3. Select **"Choose from gallery"**
4. Navigate to your WhatsApp images folder
5. Select the image you want
6. It will be uploaded to Supabase Storage

**Option 2: Use for Services**
1. Go to **Services Management**
2. Add or Edit a service
3. Tap **"Choose Image"** under Service Image
4. Select from gallery
5. Choose one of your WhatsApp images
6. Image will be uploaded and associated with that service

**Important Notes:**
- Images in `assets/images/` are LOCAL to your app code
- To show them in the database, you need to UPLOAD them via the app
- The upload process copies them to Supabase Storage (cloud)
- Once uploaded, they get a public URL
- The URL is what gets stored in the database

---

## 📊 Where Your Content Appears

### Services You Add:
- ✅ Dashboard → Catalog Tab (shows count and first 3)
- ✅ Public Salon Detail Page → Services Tab
- ✅ Booking flow (users can select your services)
- ✅ Search results (if users filter by service type)

### Images You Upload:
- **Profile Image**:
  - Salon card in search results
  - Salon detail page header
  - Booking confirmation

- **Cover Image**:
  - Top banner on salon detail page
  - Gallery tab

- **Service Images**:
  - Service listings in salon detail
  - Service selection during booking
  - Catalog tab in dashboard

### Team Members You Add:
- ✅ Dashboard → Team Tab
- ✅ Public Salon Detail Page → Staff Tab
- ✅ Booking flow (users can choose preferred staff)
- ✅ Calendar (shows which staff has which booking)

---

## 🔄 Data Flow: What Happens After Upload

1. **You Upload Image**:
   - Image picker opens
   - You select image
   - Image is converted to base64
   - Uploaded to Supabase Storage bucket
   - Unique URL generated

2. **URL Saved to Database**:
   - Service record: `image_url` field
   - Salon record: `profile_image_url` or `cover_image_url`
   - Gallery record: `image_url` field

3. **Image Displays**:
   - App fetches URL from database
   - Renders `<Image source={{ uri: url }}>`
   - Image loads from cloud storage
   - Visible to all users

---

## 🎨 Image Guidelines

### Recommended Image Sizes:
- **Salon Profile**: Square (500x500px minimum)
- **Salon Cover**: Wide (1200x675px, 16:9 ratio)
- **Service Images**: Landscape (800x450px, 16:9 ratio)
- **Gallery Images**: Any ratio (1000px width minimum)

### File Requirements:
- **Format**: JPG, PNG, WEBP
- **Max Size**: 5MB per image
- **Quality**: High resolution for best results

### Photography Tips:
- Use good lighting
- Show the actual service/salon
- Clean, professional backgrounds
- Multiple angles for gallery
- Before/after shots work great

---

## 🚀 Quick Start Checklist

**For a Complete Salon Profile:**

- [ ] **Set Profile Image** (Edit Salon screen)
- [ ] **Set Cover Image** (Edit Salon screen)
- [ ] **Add 3-5 Services** (Services Management)
  - [ ] Each with image
  - [ ] Clear pricing
  - [ ] Accurate duration
- [ ] **Add Team Members** (Team Management)
  - [ ] Names and titles
  - [ ] Specializations
- [ ] **Upload Gallery Images** (Coming soon, use service images for now)
- [ ] **Test Your Public Page**:
  - Go to home screen
  - Search for your salon
  - Tap to view detail
  - Check all tabs

---

## 🔧 Troubleshooting

**Images Not Showing?**
1. Check internet connection
2. Ensure image was uploaded (wait for success message)
3. Refresh the page (pull down to refresh)
4. Check image URL in database (should start with https://)

**Service Not Appearing?**
1. Verify salon is set up
2. Check all required fields are filled
3. Make sure you tapped "Save"
4. Refresh dashboard

**Can't Upload Image?**
1. Check camera/gallery permissions
2. Ensure image is under 5MB
3. Try a different image format
4. Check storage bucket permissions

**Edit Button Not Working?**
1. You created dedicated Services, Team screens
2. Use the "Manage" buttons on dashboard
3. Or use quick action buttons at the top
4. Navigate to `/owner/services` or `/owner/team`

---

## 📍 Screen Navigation Map

```
Dashboard
├── Quick Actions (Top)
│   ├── Calendar → /owner/calendar
│   ├── Services → /owner/services
│   └── Team → /owner/team
│
├── Tabs (Below Quick Actions)
│   ├── Overview (Stats + Today's appointments)
│   ├── Calendar (Link to calendar screen)
│   ├── Sales & CRM (Coming soon)
│   ├── Catalog
│   │   ├── Services (with Manage button → /owner/services)
│   │   └── Packages (Coming soon)
│   └── Team (with Manage button → /owner/team)
│
└── Settings Icon (Top-right) → Edit Salon
```

---

## 💡 Pro Tips

1. **Add Services First**: Before team members, so staff can be assigned to services
2. **Use Clear Names**: "Men's Haircut" is better than "Cut"
3. **Accurate Duration**: Helps with scheduling
4. **Competitive Pricing**: Research local market
5. **Professional Photos**: Good images = more bookings
6. **Update Regularly**: Add seasonal services, update prices
7. **Monitor Performance**: Dashboard shows top services
8. **Respond to Bookings**: Approve/reject quickly for better customer experience

---

## 🎯 Next Steps After Adding Content

1. **Test User Flow**:
   - Log out of owner account
   - Log in as regular user
   - Search for your salon
   - Try booking a service
   - Check if everything looks good

2. **Share Your Salon**:
   - Get the salon detail URL
   - Share with customers
   - Promote on social media

3. **Monitor Bookings**:
   - Check Calendar tab daily
   - Approve bookings promptly
   - Assign staff to appointments

4. **Gather Reviews**:
   - Encourage customers to leave reviews
   - High ratings = more visibility
   - Reviews build trust

---

## 📞 Need Help?

Common Questions:

**Q: Where is the Gallery Management screen?**
A: Coming in next update. Use service images and cover image for now.

**Q: How do I create packages?**
A: Package creation UI is coming soon. Database is ready.

**Q: Can I delete uploaded images?**
A: Yes, when you delete a service, its image is automatically removed from storage.

**Q: How many services can I add?**
A: Unlimited! Add as many as you offer.

**Q: Can customers see my images?**
A: Yes, all uploaded images appear on your public salon page.

---

That's it! You now have full control over your salon's services, team, and images. Start adding content to make your salon stand out! 🌟
