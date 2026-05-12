-- =============================================================================
-- Seed Data Script for We Bhuiyans Family Archive
-- =============================================================================
-- Run this in the Supabase SQL Editor to populate the database with sample data
-- for testing the Activity Feed, Gallery, and Stories features.
-- =============================================================================

-- =============================================================================
-- PHOTO ALBUMS
-- =============================================================================
-- Create sample photo albums with timestamps within last 90 days
-- =============================================================================

INSERT INTO photo_albums (id, title, description, cover_photo_id, created_at, created_by)
VALUES 
  -- Album 1: Family Reunion 2024
  ('a1111111-1111-1111-1111-111111111111', 'Family Reunion 2024', 'Annual family gathering at the homestead', NULL, NOW() - INTERVAL '15 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Album 2: Wedding Ceremony
  ('a2222222-2222-2222-2222-222222222222', 'Ahmed & Fatima Wedding', 'Beautiful ceremony celebrating union of two families', NULL, NOW() - INTERVAL '45 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Album 3: Childhood Memories
  ('a3333333-3333-3333-3333-333333333333', 'Childhood Memories', 'Vintage photos from our childhood years', NULL, NOW() - INTERVAL '60 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Album 4: Eid Celebrations
  ('a4444444-4444-4444-4444-444444444444', 'Eid Celebrations', 'Festive moments from Eid gatherings', NULL, NOW() - INTERVAL '30 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Album 5: Travel & Adventures
  ('a5555555-5555-5555-5555-555555555555', 'Travel & Adventures', 'Our family trips and adventures around the world', NULL, NOW() - INTERVAL '75 days', '00000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;


-- =============================================================================
-- PHOTOS
-- =============================================================================
-- Create sample photos with Cloudinary URLs and recent timestamps
-- Using placeholder images from placeholder.com for demonstration
-- =============================================================================

INSERT INTO photos (id, public_id, secure_url, width, height, format, caption, tags, album_id, created_at, uploaded_by)
VALUES
  -- Family Reunion 2024 Photos (Album 1)
  ('b1111111-1111-1111-1111-111111111111', 'seed/family-reunion-1', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/smiling-man', 1920, 1280, 'jpg', 'Family group photo at the reunion', ARRAY['family', 'reunion', 'group'], 'a1111111-1111-1111-1111-111111111111', NOW() - INTERVAL '10 days', '00000000-0000-0000-0000-000000000001'),
  ('b1111112-1111-1111-1111-111111111112', 'seed/family-reunion-2', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/kitchen-bar', 1920, 1280, 'jpg', 'Cousins together in the kitchen', ARRAY['family', 'cousins', 'food'], 'a1111111-1111-1111-1111-111111111111', NOW() - INTERVAL '11 days', '00000000-0000-0000-0000-000000000001'),
  ('b1111113-1111-1111-1111-111111111113', 'seed/family-reunion-3', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/boy-snow-hoodie', 1920, 1280, 'jpg', 'Kids playing in the backyard', ARRAY['family', 'kids', 'play'], 'a1111111-1111-1111-1111-111111111111', NOW() - INTERVAL '12 days', '00000000-0000-0000-0000-000000000001'),
  ('b1111114-1111-1111-1111-111111111114', 'seed/family-reunion-4', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/success', 1920, 1280, 'jpg', 'Elders sharing stories', ARRAY['family', 'elders', 'stories'], 'a1111111-1111-1111-1111-111111111111', NOW() - INTERVAL '13 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Wedding Ceremony Photos (Album 2)
  ('b2222221-2222-2222-2222-222222222221', 'seed/wedding-1', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/woman', 1920, 1280, 'jpg', 'Bride and groom at the altar', ARRAY['wedding', 'bride', 'groom'], 'a2222222-2222-2222-2222-222222222222', NOW() - INTERVAL '40 days', '00000000-0000-0000-0000-000000000001'),
  ('b2222222-2222-2222-2222-222222222222', 'seed/wedding-2', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/boy', 1920, 1280, 'jpg', 'Wedding party entrance', ARRAY['wedding', 'party', 'ceremony'], 'a2222222-2222-2222-2222-222222222222', NOW() - INTERVAL '42 days', '00000000-0000-0000-0000-000000000001'),
  ('b2222223-2222-2222-2222-222222222223', 'seed/wedding-3', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/girl', 1920, 1280, 'jpg', 'Flower girl spreading petals', ARRAY['wedding', 'flower-girl', 'ceremony'], 'a2222222-2222-2222-2222-222222222222', NOW() - INTERVAL '43 days', '00000000-0000-0000-0000-000000000001'),
  ('b2222224-2222-2222-2222-222222222224', 'seed/wedding-4', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/little-girl', 1920, 1280, 'jpg', 'Family toast to the couple', ARRAY['wedding', 'family', 'celebration'], 'a2222222-2222-2222-2222-222222222222', NOW() - INTERVAL '44 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Childhood Memories Photos (Album 3)
  ('b3333331-3333-3333-3333-333333333331', 'seed/childhood-1', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/kids', 1920, 1280, 'jpg', 'School days - 1985', ARRAY['childhood', 'school', 'vintage'], 'a3333333-3333-3333-3333-333333333333', NOW() - INTERVAL '55 days', '00000000-0000-0000-0000-000000000001'),
  ('b3333332-3333-3333-3333-333333333332', 'seed/childhood-2', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/female', 1920, 1280, 'jpg', 'Cousins at the river - 1988', ARRAY['childhood', 'cousins', 'summer'], 'a3333333-3333-3333-3333-333333333333', NOW() - INTERVAL '58 days', '00000000-0000-0000-0000-000000000001'),
  ('b3333333-3333-3333-3333-333333333333', 'seed/childhood-3', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/male', 1920, 1280, 'jpg', 'Grandfather teaching Quran', ARRAY['childhood', 'grandfather', 'religion'], 'a3333333-3333-3333-3333-333333333333', NOW() - INTERVAL '59 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Eid Celebrations Photos (Album 4)
  ('b4444441-4444-4444-4444-444444444441', 'seed/eid-1', 'https://res.cloudinary.com/demo/image/upload/v1/samples/food/pot-mussels', 1920, 1280, 'jpg', 'Eid feast preparation', ARRAY['eid', 'food', 'cooking'], 'a4444444-4444-4444-4444-444444444444', NOW() - INTERVAL '25 days', '00000000-0000-0000-0000-000000000001'),
  ('b4444442-4444-4444-4444-444444444442', 'seed/eid-2', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/happy', 1920, 1280, 'jpg', 'Eid greetings exchange', ARRAY['eid', 'greetings', 'family'], 'a4444444-4444-4444-4444-444444444444', NOW() - INTERVAL '26 days', '00000000-0000-0000-0000-000000000001'),
  ('b4444443-4444-4444-4444-444444444443', 'seed/eid-3', 'https://res.cloudinary.com/demo/image/upload/v1/samples/people/smile', 1920, 1280, 'jpg', 'Children in new Eid clothes', ARRAY['eid', 'children', 'clothes'], 'a4444444-4444-4444-4444-444444444444', NOW() - INTERVAL '27 days', '00000000-0000-0000-0000-000000000001'),
  
  -- Travel & Adventures Photos (Album 5)
  ('b5555551-5555-5555-5555-555555555551', 'seed/travel-1', 'https://res.cloudinary.com/demo/image/upload/v1/samples/landscapes/nature-mountains', 1920, 1280, 'jpg', 'Trip to the mountains - 2023', ARRAY['travel', 'mountains', 'nature'], 'a5555555-5555-5555-5555-555555555555', NOW() - INTERVAL '70 days', '00000000-0000-0000-0000-000000000001'),
  ('b5555552-5555-5555-5555-555555555552', 'seed/travel-2', 'https://res.cloudinary.com/demo/image/upload/v1/samples/landscapes/beach-boat', 1920, 1280, 'jpg', 'Beach vacation with family', ARRAY['travel', 'beach', 'vacation'], 'a5555555-5555-5555-5555-555555555555', NOW() - INTERVAL '72 days', '00000000-0000-0000-0000-000000000001'),
  ('b5555553-5555-5555-5555-555555555553', 'seed/travel-3', 'https://res.cloudinary.com/demo/image/upload/v1/samples/landscapes/architecture-signs', 1920, 1280, 'jpg', 'Exploring historic city', ARRAY['travel', 'history', 'culture'], 'a5555555-5555-5555-5555-555555555555', NOW() - INTERVAL '74 days', '00000000-0000-0000-0000-000000000001')
ON CONFLICT (id) DO NOTHING;


-- =============================================================================
-- STORIES
-- =============================================================================
-- Create sample published stories with recent timestamps
-- =============================================================================

INSERT INTO stories (id, title, content, language, published, created_at, updated_at, created_by)
VALUES
  -- Story 1
  ('c1111111-1111-1111-1111-111111111111', 'The Story of Our Ancestors', 
   'Our family history traces back to the early 19th century when our great-great-grandfather arrived in this region from a distant land. He was a trader who established the first marketplace in the area, and his legacy continues through generations of our family. The stories he told his children about his journey have been passed down through generations, each time gaining new details while retaining the core truth of our heritage.',
   'en', true, NOW() - INTERVAL '20 days', NOW() - INTERVAL '20 days', NULL),
  
  -- Story 2
  ('c2222222-2222-2222-2222-222222222222', 'মা-র স্মৃতি (Mother''s Memories)', 
   'আমার মা ছিলেন একজন অসাধারণ মানুষ। তিনি সবসময় আমাদের শিখাতেন যে পরিবার হলো সবচেয়ে গুরুত্বপূর্ণ। তাঁর রান্নার রেসিপি আজও আমাদের পরিবারে চলে আসছে। প্রতিটি ঈদে তিনি যে খাবার রান্না করতেন, সেগুলো আমাদের জন্য শুধু খাবার নয়, স্মৃতি।',
   'bn', true, NOW() - INTERVAL '35 days', NOW() - INTERVAL '35 days', NULL),
  
  -- Story 3
  ('c3333333-3333-3333-3333-333333333333', 'The Grand Reunion of 2024', 
   'After three long years, our family finally came together for the annual reunion. It was heartwarming to see cousins who had grown so tall, uncles and aunts who had aged gracefully, and grandparents who continue to be the pillar of our family. We shared meals, told stories, and created new memories that will last a lifetime. The youngest members of our family learned traditional songs from their elders, keeping our culture alive.',
   'en', true, NOW() - INTERVAL '8 days', NOW() - INTERVAL '8 days', NULL),
  
  -- Story 4
  ('c4444444-4444-4444-4444-444444444444', 'Traditional Recipes Preserved', 
   'Food is an integral part of our cultural identity. Our family recipes have been carefully preserved and passed down through generations. From the special biryani made during Eid to the sweet desserts prepared for weddings, each dish carries a story. In this story, I document some of our most cherished recipes that have defined our family gatherings for decades.',
   'en', true, NOW() - INTERVAL '50 days', NOW() - INTERVAL '48 days', NULL),
  
  -- Story 5
  ('c5555555-5555-5555-5555-555555555555', 'জীবনের গল্প (Story of a Lifetime)', 
   'আমার দাদু বলতেন, জীবনে সবচেয়ে গুরুত্বপূর্ণ হলো মানুষের সাথে ভালো ব্যবহার করা। তিনি নিজে সারাজীবন এই নীতি মেনে চলেছেন এবং আমাদের শিখিয়েছেন। আজ তাঁর এই শিক্ষা আমাদের পরিবারের প্রতিটি সদস্যের মধ্যে বিদ্যমান।',
   'bn', true, NOW() - INTERVAL '65 days', NOW() - INTERVAL '65 days', NULL)
ON CONFLICT (id) DO NOTHING;

UPDATE photo_albums
SET cover_photo_id = CASE id
  WHEN 'a1111111-1111-1111-1111-111111111111' THEN 'b1111111-1111-1111-1111-111111111111'::uuid
  WHEN 'a2222222-2222-2222-2222-222222222222' THEN 'b2222221-2222-2222-2222-222222222221'::uuid
  WHEN 'a3333333-3333-3333-3333-333333333333' THEN 'b3333331-3333-3333-3333-333333333331'::uuid
  WHEN 'a4444444-4444-4444-4444-444444444444' THEN 'b4444441-4444-4444-4444-444444444441'::uuid
  WHEN 'a5555555-5555-5555-5555-555555555555' THEN 'b5555551-5555-5555-5555-555555555551'::uuid
  ELSE cover_photo_id
END
WHERE id IN (
  'a1111111-1111-1111-1111-111111111111',
  'a2222222-2222-2222-2222-222222222222',
  'a3333333-3333-3333-3333-333333333333',
  'a4444444-4444-4444-4444-444444444444',
  'a5555555-5555-5555-5555-555555555555'
);


-- =============================================================================
-- VERIFICATION QUERIES
-- =============================================================================
-- Run these to verify the seed data was inserted successfully
-- =============================================================================

-- SELECT 'Photo Albums:' AS table_name, COUNT(*) AS count FROM photo_albums;
-- SELECT 'Photos:' AS table_name, COUNT(*) AS count FROM photos;
-- SELECT 'Stories:' AS table_name, COUNT(*) AS count FROM stories WHERE published = true;
-- SELECT id, title, created_at FROM photo_albums ORDER BY created_at DESC;
-- SELECT id, caption, album_id, created_at FROM photos ORDER BY created_at DESC;
-- SELECT id, title, language, published, created_at FROM stories WHERE published = true ORDER BY created_at DESC;
