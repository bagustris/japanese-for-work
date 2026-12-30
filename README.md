# Easy Japanese for Work

A comprehensive collection of Japanese workplace communication lessons based on NHK WORLD-JAPAN's "Easy Japanese for Work" series.

## About This Collection

This repository contains 46 lessons covering essential Japanese phrases and communication patterns for various workplace situations. Each lesson includes:

- **Japanese phrases** with romanization and English translations
- **Dialogue examples** demonstrating real workplace scenarios
- **Grammar explanations** and usage patterns
- **Cultural notes** about Japanese workplace customs
- **Vocabulary lists** with examples
- **Keego (polite language)** patterns for professional communication

## Quick Start

Browse all lessons: [View Full Index](index.md)

### Popular Lessons

- [Lesson 1: Expressing gratitude](lessons/lesson_01.md) - 手伝ってくださって大変助かりました
- [Lesson 7: Apologizing for being late](lessons/lesson_07.md) - 今日は遅れてしまい、申し訳ありませんでした
- [Lesson 13: Handling phone calls](lessons/lesson_13.md) - 申し訳ありません。和田は他の電話に出ております
- [Lesson 34: Asking for guidance](lessons/lesson_34.md) - お時間はとらせません。至急判断をお願いします
- [Lesson 43: Addressing client concerns](lessons/lesson_43.md) - 先ほど、何か失礼がございましたでしょうか

## Lesson Categories

### 🌟 Workplace Basics (Lessons 1-10)
Essential phrases for everyday workplace interactions, greetings, and basic communication.

### 💼 Professional Communication (Lessons 11-20)
Phone etiquette, formal requests, explanations, and professional correspondence.

### 🎯 Advanced Scenarios (Lessons 21-30)
Complex workplace situations including negotiations, conflict resolution, and team coordination.

### 🤝 Customer Service (Lesson 33)
Professional customer service communication and problem resolution.

### 🔧 Problem Solving (Lessons 34-40)
Decision-making, task management, and handling workplace challenges.

### 👥 Client Relations (Lessons 41-46)
Client communication, service excellence, and building professional relationships.

### 📚 Review Specials (Lessons 47-48)
Comprehensive review of key phrases and patterns from the entire series.

## Features of Each Lesson

Each lesson follows a comprehensive structure:

1. **Role-play Setup** - Real workplace scenario context
2. **Full Script** - Complete dialogue with Japanese, romanization, and English (Lessons 35-48: a similar conversation for extra practice, not the recording)
3. **Key Phrase** - Main expression highlighted and explained
4. **Vocabulary** - Important words with definitions and examples
5. **Cultural Notes** - Japanese workplace customs and etiquette
6. **Grammar Points** - Detailed grammar explanations with patterns
7. **Tips** - Practical usage advice
8. **Keego (Polite Language)** - Different politeness levels
9. **Kanji** - Character readings and examples
10. **Source Reference** - Link to original NHK content

## How to Use This Resource

### For Beginners
Start with **Lessons 1-10** to learn basic workplace greetings and essential phrases.

### For Intermediate Learners
Focus on **Lessons 11-30** for professional communication and common workplace scenarios.

### For Advanced Learners
Study **Lessons 34-48** for complex situations, nuanced communication, and keego mastery.

### For Specific Situations
Use the [Full Index](index.md) to find lessons relevant to your current workplace needs.

## Study Tips

1. **Practice pronunciation** - Listen to the phrases and practice speaking them aloud
2. **Understand context** - Read the cultural notes to grasp when and how to use each phrase
3. **Master keego** - Pay attention to politeness levels appropriate for different situations
4. **Review regularly** - Revisit lessons and use the review specials (47-48) to reinforce learning
5. **Apply in practice** - Try using these phrases in real workplace situations

## Lesson Structure Examples

### Sample from Lesson 1
```
Key Phrase: 手伝ってくださって大変助かりました
(Tetsudatte kudasatte taihen taskarimashita)
"Your support was extremely helpful."

Usage: Express gratitude to someone who helped you
Politeness Level: Very polite, suitable for superiors and clients
```

### Sample from Lesson 43
```
Key Phrase: 先ほど、何か失礼がございましたでしょうか
(Sakihodo, nani ka shitsuree ga gozaimashita deshoo ka)
"Was there something wrong earlier?"

Usage: Proactively ask if you offended a client
Politeness Level: Extremely polite, shows customer care
```

## Complete Lesson List

### Available Lessons (46 total)
- Lessons 1-30 ✓
- Lesson 33 ✓
- Lessons 34-48 ✓

### Missing Lessons
- Lesson 31 (pending)
- Lesson 32 (pending)

See the [Full Index](index.md) for complete details on each lesson.

## Source & Attribution

This educational collection is based on NHK WORLD-JAPAN's "Easy Japanese for Work" series.

**Official NHK Website:** https://www3.nhk.or.jp/nhkworld/en/tv/easyjapaneseforwork/

All content is compiled from publicly available NHK educational materials for learning purposes.

## License

This is an educational resource for learning Japanese workplace communication. All original content belongs to NHK WORLD-JAPAN.

## Contributing

Found a typo or error? Have suggestions for improvements? Contributions are welcome!

---

**Repository Statistics:**
- 📖 46 comprehensive lessons
- 🎯 Multiple workplace scenarios covered
- 💬 Hundreds of practical phrases
- 🏢 Suitable for various industries
- 🌐 Complete with romanization and translations

**Last Updated:** January 5, 2026

---

Begin your journey: [View All Lessons](index.md) | [Start with Lesson 1](lessons/lesson_01.md)

## Conversation transcripts with word highlighting

Each lesson shows the skit's conversation as text (transcribed from `conversation/*.pdf`, stored in
`_data/transcripts/skitNN.json`). While the lesson audio plays, the word being spoken is highlighted;
click a word or line to jump to it. The two buttons above the transcript slow the audio to 0.75× and
repeat the current line.

```bash
python3 -m venv .venv                  # needs python3-venv; pip must be available in it
.venv/bin/python -m pip install -r tools/requirements.txt
git clone https://github.com/bagustris/sherox ../sherox
bash tools/fetch_align_model.sh        # Japanese hiragana CTC model -> work/models/ (git-ignored)
.venv/bin/python tools/align_words.py  # forced alignment -> _data/dialogue/skitNN.json
```

Re-run after editing a transcript (`--check` lists stale skits, `--skit 07 --force` redoes one).
Lines marked `"unconfirmed": true` in a transcript do not match the recording and are not shown
(lesson 41); after correcting the text, remove the mark and re-run.
Rendering: `_includes/dialogue.html` + `assets/js/dialogue.js`. Never hand-edit `_data/dialogue/`.
