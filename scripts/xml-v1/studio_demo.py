#!/usr/bin/env python3
"""
Writes a synthetic Lesson Studio document covering every block type (except media).

It is generated instead of committed because the Studio's own format contains an `answers` key,
which scripts/check_protected_keys.js correctly refuses in any committed .json file.

  python3 scripts/xml-v1/studio_demo.py /tmp/studio-demo.json
  python3 scripts/xml-v1/studio_to_xml.py /tmp/studio-demo.json /tmp/studio-demo.xml
"""
import json, sys

DOC = {
 "id": "studio-demo-1",
 "title": "At the restaurant",
 "language": "English",
 "level": "A2",
 "blocks": [
  {
   "id": "h1",
   "type": "heading",
   "text": "At the restaurant",
   "subtitle": "Warm-up"
  },
  {
   "id": "b1",
   "type": "text",
   "content": "Today we will practise ordering food."
  },
  {
   "id": "b2",
   "type": "fill_blank",
   "prompt": "___ a coffee, please.",
   "answers": [
    "I'd like"
   ]
  },
  {
   "id": "b3",
   "type": "vocab_list",
   "items": [
    {
     "word": "Discovery",
     "definition": "The act of finding something.",
     "example": "The discovery amazed us."
    }
   ]
  },
  {
   "id": "b4",
   "type": "quiz",
   "question": "Main hypothesis?",
   "options": [
    "Option A",
    "Option B",
    "Option C"
   ],
   "answer": "Option A"
  },
  {
   "id": "b5",
   "type": "discussion",
   "prompts": [
    "How does this affect daily life?",
    "What should researchers prioritise?"
   ]
  },
  {
   "id": "b6",
   "type": "essay",
   "prompt": "Write your reflection."
  },
  {
   "id": "h2",
   "type": "heading",
   "text": "Practice"
  },
  {
   "id": "b7",
   "type": "matching",
   "instructions": "Match each country to its capital.",
   "pairs": [
    {
     "left": "France",
     "right": "Paris"
    },
    {
     "left": "Italy",
     "right": "Rome"
    }
   ]
  },
  {
   "id": "b8",
   "type": "true_false",
   "statements": [
    {
     "text": "The sun is a star.",
     "answer": True
    },
    {
     "text": "Paris is in Spain.",
     "answer": False
    }
   ]
  },
  {
   "id": "b9",
   "type": "word_order",
   "sentences": [
    "I would like a coffee"
   ]
  },
  {
   "id": "b10",
   "type": "sort_columns",
   "instructions": "Past or present?",
   "columns": [
    "Past",
    "Present"
   ],
   "items": [
    {
     "text": "went",
     "column": "Past"
    },
    {
     "text": "goes",
     "column": "Present"
    }
   ]
  },
  {
   "id": "b11",
   "type": "put_in_order",
   "instructions": "Morning routine.",
   "items": [
    "Wake up",
    "Have breakfast",
    "Go to work"
   ]
  },
  {
   "id": "b12",
   "type": "flashcards",
   "cards": [
    {
     "front": "hola",
     "back": "hello"
    }
   ]
  },
  {
   "id": "b13",
   "type": "hangman",
   "words": [
    {
     "word": "house",
     "hint": "where you live"
    },
    {
     "word": "garden"
    }
   ]
  },
  {
   "id": "b14",
   "type": "anagram",
   "words": [
    {
     "word": "teacher",
     "hint": "works at a school"
    }
   ]
  },
  {
   "id": "b15",
   "type": "word_search",
   "directions": "basic",
   "words": [
    "apple",
    "bread"
   ]
  },
  {
   "id": "b16",
   "type": "crossword",
   "entries": [
    {
     "word": "teacher",
     "clue": "works at a school"
    },
    {
     "word": "lesson",
     "clue": "a class"
    }
   ]
  },
  {
   "id": "b17",
   "type": "memory_match",
   "pairs": [
    {
     "a": "cat",
     "b": "gato"
    },
    {
     "a": "dog",
     "b": "perro"
    }
   ]
  },
  {
   "id": "b18",
   "type": "correction",
   "pairs": [
    {
     "incorrect": "more better",
     "correct": "much better"
    }
   ]
  },
  {
   "id": "b19",
   "type": "grammar_focus",
   "grammarId": "en-present-perfect"
  },
  {
   "id": "b20",
   "type": "teacher_note",
   "text": "Aim: 5 minutes."
  }
 ]
}

if __name__ == '__main__':
    with open(sys.argv[1], 'w', encoding='utf-8') as fh:
        json.dump(DOC, fh, indent=1, ensure_ascii=False)
