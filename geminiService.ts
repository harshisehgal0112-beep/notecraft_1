import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  DepthOption,
  GenerateStudyKitRequest,
  GenerateStudyKitResponse,
  StyleOption,
} from '../src/types/study.ts';
import {
  resolveTopicImages,
  type VisualSuggestionInput,
} from './topicImages.ts';
import { deriveMindMapFromNotes } from '../src/utils/topicVisuals.ts';

const DEPTH_INSTRUCTIONS: Record<DepthOption, string> = {
  concise:
    'Keep output crisp and high-yield: 3-4 major note sections, focused bullet points, and 6-8 essential flashcards.',
  balanced:
    'Provide thorough coverage of every major concept without bloat: 4-6 well-organized note sections, clear subsections where helpful, and 10-12 flashcards.',
  comprehensive:
    'Provide exhaustive, detailed academic coverage preserving all mechanisms, steps, nuances, dates, and formulas across the full text, with 14-18 flashcards.',
};

const STYLE_INSTRUCTIONS: Record<StyleOption, string> = {
  'exam-prep':
    'Prioritize testable concepts, cause-and-effect chains, distinctions, definitions, and high-yield exam traps.',
  'beginner-friendly':
    'Explain technical terms clearly in plain language grounded in the source text, using logical step-by-step progression.',
  academic:
    'Use precise scholarly terminology, rigorous conceptual hierarchy, and formal phrasing faithful to the source.',
  'bullet-first':
    'Maximize scannability with tight, parallel bullet points, bolded lead-in terms (**Term:** explanation), and minimal prose.',
};

const STUDY_KIT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    isInsufficientInput: {
      type: Type.BOOLEAN,
      description:
        'True ONLY if the pasted text is nonsensical, gibberish, or lacks enough factual substance to build grounded notes.',
    },
    insufficiencyReason: {
      type: Type.STRING,
      description:
        'Helpful explanation to the user if isInsufficientInput is true; empty string otherwise.',
    },
    structuredNotes: {
      type: Type.OBJECT,
      properties: {
        sections: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              heading: { type: Type.STRING },
              overview: { type: Type.STRING },
              keyPoints: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description:
                  'Bullet points using **Key Term:** explanation format where helpful, strictly derived from source text.',
              },
              subsections: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subheading: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['subheading', 'bullets'],
                },
              },
            },
            required: ['heading', 'overview', 'keyPoints'],
          },
        },
        keyTakeaways: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: '3-5 overarching synthesis takeaways grounded in the text.',
        },
      },
      required: ['sections', 'keyTakeaways'],
    },
    smartSummary: {
      type: Type.OBJECT,
      properties: {
        tldr: {
          type: Type.STRING,
          description: 'Exactly 3 crisp sentences summarizing the core message of the material.',
        },
        executive: {
          type: Type.STRING,
          description: 'One cohesive paragraph capturing the main thesis, mechanisms, and outcomes.',
        },
        detailed: {
          type: Type.STRING,
          description: 'A multi-paragraph thorough walkthrough covering the entire pasted document.',
        },
      },
      required: ['tldr', 'executive', 'detailed'],
    },
    revisionSheet: {
      type: Type.OBJECT,
      properties: {
        definitions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              term: { type: Type.STRING },
              definition: { type: Type.STRING },
            },
            required: ['term', 'definition'],
          },
        },
        coreConcepts: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        formulasAndFacts: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description:
            'Equations, dates, numerical constants, pathways, or critical facts explicitly stated in the text.',
        },
        examQuestions: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: { type: Type.STRING },
              answerHint: { type: Type.STRING },
            },
            required: ['question', 'answerHint'],
          },
        },
      },
      required: ['definitions', 'coreConcepts', 'formulasAndFacts', 'examQuestions'],
    },
    flashcards: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          front: { type: Type.STRING, description: 'Focused question or prompt.' },
          back: { type: Type.STRING, description: 'Clear, accurate answer grounded in the text.' },
          topicTag: { type: Type.STRING, description: 'Short 1-3 word subtopic label.' },
        },
        required: ['front', 'back', 'topicTag'],
      },
    },
    visualSuggestions: {
      type: Type.ARRAY,
      description:
        'Exactly 3 educational visual/diagram ideas strictly specific to the study topic and sections.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Short clear visual card title (3-6 words).',
          },
          caption: {
            type: Type.STRING,
            description: 'One concise educational sentence explaining what this visual clarifies.',
          },
          searchQuery: {
            type: Type.STRING,
            description:
              'Unmistakable 2-4 word encyclopedia/diagram search term explicitly tied to the main topic (e.g., "Photosynthesis chloroplast", "Mitochondrion", "Spinning jenny", "Artificial neural network"). Never use generic words like "Overview" or "Chapter 4".',
          },
          keyLabels: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: '3-4 concise 2-3 word labels or components featured in this concept.',
          },
        },
        required: ['title', 'caption', 'searchQuery', 'keyLabels'],
      },
    },
    mindMap: {
      type: Type.OBJECT,
      description:
        'Structured radial mind map organizing the central topic into 4-6 distinct color-coded concept branches and crisp child leaf nodes.',
      properties: {
        centralTopic: {
          type: Type.STRING,
          description: 'Concise central hub title (2-6 words).',
        },
        centralSubtitle: {
          type: Type.STRING,
          description: 'Short 3-6 word descriptor under the central hub.',
        },
        branches: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              label: {
                type: Type.STRING,
                description: 'Short branch heading (2-5 words).',
              },
              summary: {
                type: Type.STRING,
                description: 'One crisp sentence explaining this branch.',
              },
              children: {
                type: Type.ARRAY,
                items: {
                  type: Type.STRING,
                  description: '3-5 concise child concept nodes (2-7 words each).',
                },
              },
            },
            required: ['id', 'label', 'summary', 'children'],
          },
        },
      },
      required: ['centralTopic', 'centralSubtitle', 'branches'],
    },
  },
  required: [
    'isInsufficientInput',
    'insufficiencyReason',
    'structuredNotes',
    'smartSummary',
    'revisionSheet',
    'flashcards',
    'visualSuggestions',
    'mindMap',
  ],
};

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const msg = error instanceof Error ? error.message : String(error);
      const isTransient =
        msg.includes('503') ||
        msg.includes('500') ||
        msg.includes('429') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('ECONNRESET');

      if (!isTransient || attempt === maxRetries) {
        throw error;
      }
      const delayMs = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
  throw lastError;
}

export async function generateStudyKitFromText(
  req: GenerateStudyKitRequest
): Promise<GenerateStudyKitResponse> {
  const ai = getClient();
  const mode = req.mode === 'topic-only' ? 'topic-only' : 'source-grounded';
  const hasSource = req.sourceText.trim().length > 0;

  const groundingInstructions =
    mode === 'topic-only'
      ? [
          'TOPIC OVERVIEW MODE: The user requested a study kit generated directly from the provided Topic / Chapter Title (with optional brief notes).',
          'Provide accurate, well-established textbook-level educational explanations, definitions, and flashcards for this topic.',
          'If any brief source text is included, incorporate it faithfully.',
          'Only set isInsufficientInput to true if the Topic Title itself is completely nonsensical or unintelligible.',
        ]
      : [
          'STRICT GROUNDING RULE: Base 100% of your structured notes, summaries, definitions, formulas/facts, exam questions, and flashcards strictly on the user-provided Title and Source Material.',
          'NEVER invent outside facts, dates, equations, citations, or external details not present in the source text.',
          'If the source text is gibberish, nonsensical, or too unclear/fragmented to generate reliable study materials, set isInsufficientInput to true and explain what is needed in insufficiencyReason.',
          'LONG-CONTEXT PRESERVATION: Cover the beginning, middle, and end of the provided document evenly so later sections are never omitted or truncated.',
        ];

  const systemInstruction = [
    'You are NoteCraft AI, a rigorous academic study architect.',
    ...groundingInstructions,
    'Use **bold** markdown around key terms inside bullet points where helpful (e.g., "**Photolysis:** Water splitting..."). Do not use HTML tags.',
    'Generate exactly 3 visualSuggestions strictly specific to the topic title and core subject so students see directly relevant diagrams and photographs. Keep each searchQuery focused on concrete encyclopedic concepts (never generic labels like "Key Takeaways" or "Chapter 4").',
    'Also generate a complete mindMap with centralTopic, centralSubtitle, and 4-6 concise branches (each with 3-5 short child nodes) faithfully mapped to the source material or topic title.',
    `Depth requirement: ${DEPTH_INSTRUCTIONS[req.depth]}`,
    `Style requirement: ${STYLE_INSTRUCTIONS[req.style]}`,
    req.customRefinement?.trim()
      ? `Custom user refinement instruction: ${req.customRefinement.trim()}`
      : '',
  ]
    .filter(Boolean)
    .join('\n\n');

  const userPrompt =
    mode === 'topic-only'
      ? `Topic / Chapter Title: ${req.title.trim()}
${
  hasSource
    ? `\nAdditional Context Provided:\n${req.sourceText.trim()}\n`
    : ''
}
Generate a comprehensive, accurate Study Kit JSON for this topic or chapter.`
      : `Topic / Chapter Title: ${req.title.trim()}

--- BEGIN SOURCE MATERIAL ---
${req.sourceText.trim()}
--- END SOURCE MATERIAL ---

Generate the complete Study Kit JSON strictly grounded in the source material above.`;

  const runModel = async (
    model: string,
    thinkingLevel: ThinkingLevel
  ) => {
    return ai.models.generateContent({
      model,
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: STUDY_KIT_SCHEMA,
        thinkingConfig: {
          thinkingLevel,
        },
      },
    });
  };

  let response;
  try {
    response = await withRetry(
      () => runModel('gemini-4-hydrogen', ThinkingLevel.LOW),
      1
    );
  } catch (primaryErr) {
    const msg =
      primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    const isTransient =
      msg.includes('503') ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('high demand') ||
      msg.includes('429') ||
      msg.includes('RESOURCE_EXHAUSTED');
    if (!isTransient) {
      throw primaryErr;
    }
    response = await withRetry(
      () => runModel('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL),
      0
    );
  }

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('The model returned an empty response. Please try again.');
  }

  type RawGeminiStudyPayload = GenerateStudyKitResponse & {
    visualSuggestions?: VisualSuggestionInput[];
  };

  let parsed: RawGeminiStudyPayload;
  try {
    parsed = JSON.parse(rawText) as RawGeminiStudyPayload;
  } catch {
    throw new Error('Unable to parse structured study kit output. Please try generating again.');
  }

  const { visualSuggestions, ...studyKitPayload } = parsed;

  if (!studyKitPayload.isInsufficientInput) {
    const suggestions: VisualSuggestionInput[] =
      Array.isArray(visualSuggestions) && visualSuggestions.length > 0
        ? visualSuggestions
        : (studyKitPayload.structuredNotes?.sections ?? []).slice(0, 3).map((sec) => ({
            title: sec.heading,
            caption: sec.overview || `Visual study reference for ${sec.heading}.`,
            searchQuery: sec.heading,
            keyLabels: sec.keyPoints.slice(0, 4).map((p) => p.replace(/\*\*/g, '').slice(0, 28)),
          }));

    studyKitPayload.topicImages = await resolveTopicImages(suggestions, req.title);
    if (!studyKitPayload.mindMap || !studyKitPayload.mindMap.branches?.length) {
      studyKitPayload.mindMap = deriveMindMapFromNotes(
        req.title,
        studyKitPayload.structuredNotes
      );
    }
  } else {
    studyKitPayload.topicImages = [];
  }

  return studyKitPayload;
}
