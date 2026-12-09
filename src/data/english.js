export const LEVELS = [
  { id: 1, title: 'Absolute Beginner', ar: 'مبتدئ مطلق', color: '#6cf2c2', icon: 'A', lessons: 6 },
  { id: 2, title: 'Beginner', ar: 'مبتدئ', color: '#62b7ff', icon: 'Aa', lessons: 6 },
  { id: 3, title: 'Elementary', ar: 'تمهيدي', color: '#9d85ff', icon: '01', lessons: 6 },
  { id: 4, title: 'Pre-Intermediate', ar: 'ما قبل المتوسط', color: '#ffb657', icon: '→', lessons: 6 },
  { id: 5, title: 'Intermediate', ar: 'متوسط', color: '#ff7d70', icon: '◆', lessons: 6 },
  { id: 6, title: 'Upper-Intermediate', ar: 'فوق المتوسط', color: '#ec79c8', icon: '★', lessons: 6 },
  { id: 7, title: 'Advanced', ar: 'متقدم', color: '#f4de68', icon: '∞', lessons: 6 }
];

export const LESSONS = [
  { id: 'hello', level: 1, title: 'Hello & Introductions', ar: 'التحية والتعريف', words: [
    ['Hello', 'مرحبا'], ['Goodbye', 'وداعا'], ['My name is...', 'اسمي...'], ['Nice to meet you', 'تشرفت بمعرفتك']
  ], example: 'Hello! My name is Gamal. Nice to meet you.', translation: 'مرحبا! اسمي جمال. تشرفت بمعرفتك.' },
  { id: 'alphabet', level: 1, title: 'The English Alphabet', ar: 'الحروف الإنجليزية', words: [
    ['Apple', 'تفاحة'], ['Book', 'كتاب'], ['Cat', 'قطة'], ['Dog', 'كلب']
  ], example: 'A for apple, B for book, C for cat.', translation: 'A لتفاحة، B لكتاب، C لقطة.' },
  { id: 'numbers', level: 1, title: 'Numbers & Colors', ar: 'الأرقام والألوان', words: [
    ['One', 'واحد'], ['Red', 'أحمر'], ['Blue', 'أزرق'], ['Seven', 'سبعة']
  ], example: 'I have seven blue pencils.', translation: 'لدي سبع أقلام زرقاء.' },
  { id: 'family', level: 2, title: 'Family & People', ar: 'العائلة والأشخاص', words: [
    ['Mother', 'أم'], ['Father', 'أب'], ['Sister', 'أخت'], ['Brother', 'أخ']
  ], example: 'My mother and father are here.', translation: 'أمي وأبي هنا.' },
  { id: 'present-simple', level: 2, title: 'Present Simple', ar: 'المضارع البسيط', words: [
    ['I work', 'أنا أعمل'], ['You study', 'أنت تدرس'], ['We live', 'نحن نسكن'], ['They speak', 'هم يتحدثون']
  ], example: 'I work every day.', translation: 'أنا أعمل كل يوم.' },
  { id: 'daily', level: 3, title: 'Daily Routines', ar: 'روتين يومي', words: [
    ['Wake up', 'استيقظ'], ['Breakfast', 'فطور'], ['Go to work', 'اذهب للعمل'], ['Sleep', 'أنام']
  ], example: 'I wake up at seven and have breakfast.', translation: 'أستيقظ في الساعة السابعة وأفطر.' },
  { id: 'past', level: 3, title: 'Past Simple', ar: 'الماضي البسيط', words: [
    ['Went', 'ذهب'], ['Saw', 'رأى'], ['Bought', 'اشترى'], ['Played', 'لعب']
  ], example: 'Yesterday, I went to the park.', translation: 'أمبارح، ذهبْت إلى الحديقة.' },
  { id: 'travel', level: 4, title: 'Travel & Directions', ar: 'السفر والاتجاهات', words: [
    ['Turn left', 'انعطف يسارًا'], ['Ticket', 'تذكرة'], ['Airport', 'مطار'], ['Straight ahead', 'إلى الأمام']
  ], example: 'Turn left at the bank, then go straight.', translation: 'انعطف يسارًا عند البنك ثم امشِ مباشرة.' },
  { id: 'conversation', level: 5, title: 'Real-life Conversation', ar: 'محادثة واقعية', words: [
    ['Would you like?', 'هل ترغب؟'], ['Could you help?', 'هل يمكنك المساعدة؟'], ['In my opinion', 'في رأيي'], ['Exactly', 'بالضبط']
  ], example: 'Could you help me find this address?', translation: 'هل يمكنك مساعدتي في العثور على هذا العنوان؟' },
  { id: 'writing', level: 5, title: 'Writing a Paragraph', ar: 'كتابة فقرة', words: [
    ['First', 'أولًا'], ['However', 'ولكن'], ['Finally', 'أخيرًا'], ['For example', 'على سبيل المثال']
  ], example: 'First, introduce your idea. However, explain both sides.', translation: 'أولًا، قدم فكرتك. ولكن اشرح الجانبين.' },
  { id: 'work', level: 6, title: 'Professional English', ar: 'الإنجليزية المهنية', words: [
    ['Meeting', 'اجتماع'], ['Deadline', 'موعد تسليم'], ['Feedback', 'ملاحظات'], ['Proposal', 'اقتراح']
  ], example: 'The proposal is ready for the meeting.', translation: 'الاقتراح جاهز للاجتماع.' },
  { id: 'academic', level: 7, title: 'Academic Language', ar: 'اللغة الأكاديمية', words: [
    ['Analyze', 'يحلل'], ['Evidence', 'دليل'], ['Research', 'بحث'], ['Conclusion', 'استنتاج']
  ], example: 'The research provides evidence for our conclusion.', translation: 'يقدم البحث دليلًا لاستنتاجنا.' }
];

export const SHOP_ITEMS = [
  { id: 'hoodie', name: 'Neon Hoodie', ar: 'هودي نيون', rarity: 'RARE', price: 260, icon: '🧥', unlock: 'coins' },
  { id: 'crown', name: 'Quest Crown', ar: 'تاج المغامرة', rarity: 'LEGENDARY', price: 480, icon: '👑', unlock: 'gems' },
  { id: 'glasses', name: 'Cyber Glasses', ar: 'نظارة سايبَر', rarity: 'EPIC', price: 360, icon: '🕶️', unlock: 'coins' },
  { id: 'cap', name: 'Explorer Cap', ar: 'قبعة مستكشف', rarity: 'COMMON', price: 120, icon: '🧢', unlock: 'coins' },
  { id: 'sneakers', name: 'Nova Sneakers', ar: 'حذاء نوفا', rarity: 'RARE', price: 300, icon: '👟', unlock: 'coins' },
  { id: 'backpack', name: 'Scholar Pack', ar: 'حقيبة الباحث', rarity: 'EPIC', price: 420, icon: '🎒', unlock: 'coins' }
];
