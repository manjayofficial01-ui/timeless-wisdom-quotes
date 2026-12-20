// Timeless Wisdom Quotes — shared data (moods, lenses, curated deck).
// Plain script: exposes window.DOQ for popup.js.

(function () {
  const MOODS = [
    ["happy", "Happy"],
    ["calm", "Calm"],
    ["hopeful", "Hopeful"],
    ["grateful", "Grateful"],
    ["motivated", "Motivated"],
    ["restless", "Restless"],
    ["tired", "Tired"],
    ["anxious", "Anxious"],
    ["overwhelmed", "Overwhelmed"],
    ["lonely", "Lonely"],
    ["sad", "Sad"],
    ["nostalgic", "Nostalgic"],
  ];

  const VALENCE = {
    happy: "high", hopeful: "high", grateful: "high", motivated: "high",
    calm: "calm", restless: "seeking", nostalgic: "seeking",
    tired: "low", anxious: "low", overwhelmed: "low", lonely: "low", sad: "low",
  };

  const LENS_LABEL = {
    stoic: "A stoic take",
    poetic: "A poetic note",
    scientific: "Through science",
    humorous: "A wry smile",
    spiritual: "A quiet whisper",
    literary: "From literature",
    minimalist: "A minimal truth",
    rebel: "A gentle push",
  };

  const LENS_HUE = {
    stoic: "#6B7D6A",
    poetic: "#A26E7C",
    scientific: "#5E7E97",
    humorous: "#C08A3E",
    spiritual: "#8B6FA0",
    literary: "#7C6455",
    minimalist: "#8A8A8A",
    rebel: "#B0503F",
  };

  // Curated public-domain / classic lines, tagged by valence + time fit.
  const DECK = [
    { q: "The wound is the place where the Light enters you.", a: "Rumi", v: "low", t: "any", l: "spiritual" },
    { q: "Even the darkest night will end and the sun will rise.", a: "Victor Hugo", v: "low", t: "evening", l: "literary" },
    { q: "This too shall pass.", a: "Persian proverb", v: "low", t: "any", l: "stoic" },
    { q: "The best way out is always through.", a: "Robert Frost", v: "low", t: "any", l: "literary" },
    { q: "Fall seven times, stand up eight.", a: "Japanese proverb", v: "low", t: "morning", l: "stoic" },
    { q: "You do not have to be good. You only have to let the soft animal of your body love what it loves.", a: "Mary Oliver", v: "low", t: "any", l: "poetic" },
    { q: "Almost everything will work again if you unplug it for a few minutes, including you.", a: "Anne Lamott", v: "low", t: "evening", l: "humorous" },
    { q: "The impediment to action advances action. What stands in the way becomes the way.", a: "Marcus Aurelius", v: "low", t: "morning", l: "stoic" },
    { q: "He who has a why to live can bear almost any how.", a: "Friedrich Nietzsche", v: "low", t: "any", l: "literary" },
    { q: "Everything can be taken from a man but one thing: the last of the human freedoms.", a: "Viktor Frankl", v: "low", t: "any", l: "stoic" },
    { q: "In the middle of winter, I found there was, within me, an invincible summer.", a: "Albert Camus", v: "low", t: "evening", l: "poetic" },

    { q: "Happiness depends upon ourselves.", a: "Aristotle", v: "high", t: "morning", l: "stoic" },
    { q: "Joy is not in things; it is in us.", a: "Richard Wagner", v: "high", t: "any", l: "poetic" },
    { q: "Wherever you go, go with all your heart.", a: "Confucius", v: "high", t: "any", l: "spiritual" },
    { q: "Start where you are. Use what you have. Do what you can.", a: "Arthur Ashe", v: "high", t: "morning", l: "minimalist" },
    { q: "Do small things with great love.", a: "Mother Teresa", v: "high", t: "any", l: "spiritual" },
    { q: "Let us be grateful to people who make us happy.", a: "Marcel Proust", v: "high", t: "any", l: "literary" },
    { q: "Every morning we are born again. What we do today is what matters most.", a: "Buddha", v: "high", t: "morning", l: "spiritual" },
    { q: "The future belongs to those who believe in the beauty of their dreams.", a: "Eleanor Roosevelt", v: "high", t: "morning", l: "rebel" },
    { q: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", a: "Will Durant", v: "high", t: "morning", l: "scientific" },
    { q: "Whether you think you can or you think you can't, you're right.", a: "Henry Ford", v: "high", t: "morning", l: "rebel" },
    { q: "Nothing is impossible; the word itself says 'I'm possible'.", a: "Audrey Hepburn", v: "high", t: "any", l: "humorous" },

    { q: "Adopt the pace of nature: her secret is patience.", a: "Ralph Waldo Emerson", v: "calm", t: "morning", l: "poetic" },
    { q: "Within you, there is a stillness and a sanctuary to which you can retreat at any time.", a: "Hermann Hesse", v: "calm", t: "evening", l: "spiritual" },
    { q: "Nature does not hurry, yet everything is accomplished.", a: "Lao Tzu", v: "calm", t: "any", l: "stoic" },
    { q: "Smile, breathe and go slowly.", a: "Thich Nhat Hanh", v: "calm", t: "any", l: "minimalist" },
    { q: "Silence is a source of great strength.", a: "Lao Tzu", v: "calm", t: "evening", l: "stoic" },
    { q: "Rest is not idleness.", a: "John Lubbock", v: "calm", t: "evening", l: "minimalist" },

    { q: "Not all those who wander are lost.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "literary" },
    { q: "The cure for boredom is curiosity. There is no cure for curiosity.", a: "Dorothy Parker", v: "seeking", t: "any", l: "humorous" },
    { q: "I have not failed. I've found ten thousand ways that won't work.", a: "Thomas Edison", v: "seeking", t: "morning", l: "scientific" },
    { q: "No man ever steps in the same river twice.", a: "Heraclitus", v: "seeking", t: "any", l: "stoic" },
    { q: "The only true wisdom is in knowing you know nothing.", a: "Socrates", v: "seeking", t: "any", l: "stoic" },
    { q: "Memory is the diary we all carry about with us.", a: "Oscar Wilde", v: "seeking", t: "evening", l: "literary" },
    { q: "Life can only be understood backwards; but it must be lived forwards.", a: "Søren Kierkegaard", v: "seeking", t: "any", l: "literary" },
    { q: "What you seek is seeking you.", a: "Rumi", v: "seeking", t: "morning", l: "spiritual" },
    { q: "A ship in harbor is safe, but that is not what ships are built for.", a: "John A. Shedd", v: "seeking", t: "morning", l: "rebel" },
    { q: "Yesterday I was clever, so I wanted to change the world. Today I am wise, so I am changing myself.", a: "Rumi", v: "seeking", t: "any", l: "spiritual" },

    { q: "You have power over your mind — not outside events. Realize this, and you will find strength.", a: "Marcus Aurelius", v: "any", t: "morning", l: "stoic" },
    { q: "It is not the event, but our opinion about it, that upsets us.", a: "Epictetus", v: "any", t: "any", l: "stoic" },
    { q: "When you arise in the morning, think what a precious privilege it is to be alive.", a: "Marcus Aurelius", v: "any", t: "morning", l: "stoic" },
    { q: "The soul becomes dyed with the color of its thoughts.", a: "Marcus Aurelius", v: "any", t: "any", l: "stoic" },

    { q: "Know thyself.", a: "Inscription at Delphi", v: "any", t: "any", l: "stoic" },
    { q: "The journey of a thousand miles begins with a single step.", a: "Lao Tzu", v: "high", t: "morning", l: "minimalist" },
    { q: "That which does not kill us makes us stronger.", a: "Friedrich Nietzsche", v: "low", t: "any", l: "stoic" },
    { q: "The mind is everything. What you think you become.", a: "Buddha", v: "seeking", t: "any", l: "spiritual" },
    { q: "Peace comes from within. Do not seek it without.", a: "Buddha", v: "calm", t: "any", l: "spiritual" },
    { q: "Turn your face to the sun and the shadows fall behind you.", a: "Maori proverb", v: "high", t: "any", l: "poetic" },
    { q: "A smooth sea never made a skilled sailor.", a: "Proverb", v: "low", t: "any", l: "rebel" },
    { q: "Little by little, one travels far.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "poetic" },
    { q: "All we have to decide is what to do with the time that is given us.", a: "J.R.R. Tolkien", v: "seeking", t: "any", l: "literary" },
    { q: "It always seems impossible until it is done.", a: "Nelson Mandela", v: "high", t: "any", l: "rebel" },
    { q: "The best time to plant a tree was twenty years ago. The second best time is now.", a: "Proverb", v: "high", t: "morning", l: "rebel" },
    { q: "Every storm runs out of rain.", a: "Maya Angelou", v: "low", t: "any", l: "poetic" },
    { q: "You are the sky. Everything else is just the weather.", a: "Pema Chödrön", v: "calm", t: "any", l: "spiritual" },
    { q: "Do what you can, with what you have, where you are.", a: "Theodore Roosevelt", v: "high", t: "any", l: "minimalist" },
    { q: "Believe you can and you're halfway there.", a: "Theodore Roosevelt", v: "high", t: "morning", l: "rebel" },
    { q: "Keep your face always toward the sunshine, and shadows will fall behind you.", a: "Walt Whitman", v: "high", t: "morning", l: "poetic" },
    { q: "Happiness is not something ready made. It comes from your own actions.", a: "Dalai Lama", v: "high", t: "any", l: "spiritual" },
    { q: "Out of suffering have emerged the strongest souls.", a: "Kahlil Gibran", v: "low", t: "any", l: "poetic" },
    { q: "The deeper that sorrow carves into your being, the more joy you can contain.", a: "Kahlil Gibran", v: "low", t: "any", l: "poetic" },
    { q: "Tough times never last, but tough people do.", a: "Robert H. Schuller", v: "low", t: "any", l: "rebel" },
    { q: "If you are going through hell, keep going.", a: "Winston Churchill", v: "low", t: "any", l: "rebel" },
    { q: "Success is not final, failure is not fatal: it is the courage to continue that counts.", a: "Winston Churchill", v: "low", t: "any", l: "stoic" },
    { q: "Optimism is the faith that leads to achievement. Nothing can be done without hope and confidence.", a: "Helen Keller", v: "high", t: "morning", l: "literary" },
    { q: "We may encounter many defeats but we must not be defeated.", a: "Maya Angelou", v: "low", t: "any", l: "literary" },
    { q: "Never confuse a single defeat with a final defeat.", a: "F. Scott Fitzgerald", v: "low", t: "any", l: "literary" },
    { q: "Courage does not always roar. Sometimes courage is the quiet voice at the end of the day saying, I will try again tomorrow.", a: "Mary Anne Radmacher", v: "low", t: "evening", l: "literary" },
    { q: "Alone we can do so little; together we can do so much.", a: "Helen Keller", v: "low", t: "any", l: "literary" },
  ];

  window.DOQ = { MOODS, VALENCE, LENS_LABEL, LENS_HUE, DECK };
})();
