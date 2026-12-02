/** Proposed teaching briefs. A Deaf FSL educator must review language and assessments before publication. */
export interface CurriculumUnit {
  title: string;
  goal: string;
  lessons: [string, string, string, string];
  concepts: string[];
  scene: string;
  mediaIds: string[];
}
export interface CurriculumStage {
  title: string;
  summary: string;
  outcomes: string[];
  assessment: string;
  units: CurriculumUnit[];
}
const unit = (title: string, goal: string, lessons: CurriculumUnit['lessons'], concepts: string, scene: string, mediaIds: string[] = []): CurriculumUnit =>
  ({ title, goal, lessons, concepts: concepts.split('|'), scene, mediaIds });

export const curriculum: CurriculumStage[] = [
  {
    title: 'Beginner', summary: 'Meet FSL as a language, then build a first respectful exchange.',
    outcomes: ['Recognize the whole signer and visual turn-taking.', 'Understand greetings in their setting.', 'Ask for repetition and introduce yourself with reviewed material.'],
    assessment: 'Follow a short first-meeting exchange and explain when to ask for clarification.',
    units: [
      unit('A new way to connect', 'Build visual attention and distinguish greetings from English word-for-word translation.', ['Welcome to FSL', 'First greetings', 'Polite exchanges', 'Greetings in context'], 'hello|hi|please|thank you|welcome|greetings', 'Two people meet, greet and thank one another.', ['hello', 'hi', 'greetings', 'please', 'thank-you', 'welcome']),
      unit('Everyday greetings', 'Select an appropriate greeting or farewell for the time and situation.', ['Morning and noon', 'Afternoon and evening', 'Checking in', 'Saying goodbye'], 'good morning|good noon|good afternoon|good evening|good night|how are you|I am fine|see you later|see you soon|see you tomorrow|see you next week', 'A daytime greeting, a check-in and an evening farewell.', ['good-morning', 'good-noon', 'good-afternoon', 'good-evening', 'good-night', 'how-are-you', 'im-fine', 'see-you-later', 'see-you-soon', 'see-you-tomorrow', 'see-you-next-week']),
      unit('Polite exchanges', 'Repair a misunderstanding and respect another person’s communication preferences.', ['Getting attention respectfully', 'Asking for repetition', 'Adjusting the pace', 'Checking understanding'], 'excuse me|sorry|again please|slower please|I do not understand|help|yes|no', 'A signer misses a message, asks for repetition and checks the meaning.', ['please', 'thank-you']),
      unit('Your first conversations', 'Exchange introductions using educator-selected FSL and fingerspelling.', ['Meeting someone new', 'Names and fingerspelling', 'Your communication preferences', 'A first conversation'], 'nice to meet you|name|my name|your name|Deaf|hearing|FSL|A–Z fingerspelling', 'Two people introduce themselves, exchange names and close the conversation.', ['nice-to-meet-you']),
    ],
  },
  {
    title: 'Basic Communicator', summary: 'Talk about people, everyday objects and your own needs.',
    outcomes: ['Identify relationships without imposing English gender rules.', 'Recognize common objects and quantities in context.', 'Take part in an introduction with a communication-repair strategy.'],
    assessment: 'Understand a short home or school introduction, identify people and needs, and request clarification.',
    units: [
      unit('Meet the family', 'Understand how a signer introduces people and their relationships.', ['Parents and caregivers', 'Siblings and grandparents', 'Relationships in context', 'Introducing a family'], 'family|mother|father|parent|caregiver|sibling|brother|sister|grandmother|grandfather|child|partner', 'A signer introduces a fictional family; an educator chooses relationship vocabulary and variants.'),
      unit('People around us', 'Identify people, roles and references in a shared setting.', ['Friends and classmates', 'People at school', 'People in the community', 'Who are we talking about?'], 'friend|classmate|teacher|student|neighbor|interpreter|person|people', 'Two signers identify a friend, a teacher and a community member.'),
      unit('Everyday essentials', 'Recognize familiar objects, quantities and simple requests.', ['Things we use', 'Food and drink', 'Numbers in context', 'Asking for an item'], 'water|food|rice|eat|drink|book|pen|bag|phone|money|numbers 0–20', 'A learner asks for a drink and a school item, using quantities where appropriate.'),
      unit('Introducing yourself', 'Combine an introduction with where you learn, live or work.', ['About me', 'Where I live', 'School and work', 'A complete introduction'], 'I or me|you|we|live|home|school|work|age|from|name spelling', 'Two people exchange a short introduction, then repair one unfamiliar name.'),
    ],
  },
  {
    title: 'Developing Communicator', summary: 'Ask questions, discuss routines and find your way around.',
    outcomes: ['Distinguish educator-modeled questions and responses.', 'Follow a daily routine and time reference.', 'Ask for directions or help and confirm the reply.'],
    assessment: 'Follow a daily plan, locate a place and negotiate a simple need using natural FSL.',
    units: [
      unit('Asking questions', 'Recognize questions through the full signer and their context.', ['Who and what', 'Where and when', 'Why and how', 'Questions and replies'], 'who|what|where|when|why|how|which|how many|yes-no questions', 'Two signers arrange an activity and clarify who, where and when.'),
      unit('Daily routines', 'Understand everyday activities and time references.', ['Morning routines', 'School or work day', 'Days and time', 'Making a simple plan'], 'wake up|sleep|wash|eat breakfast|study|go to work|today|yesterday|tomorrow|days of the week|time', 'A signer describes a typical day and a change to tomorrow’s schedule.'),
      unit('Places and directions', 'Understand locations and routes in a shared visual setting.', ['Places in the community', 'Finding a place', 'Following directions', 'Checking the route'], 'school|hospital|market|home|toilet|left|right|straight|near|far|here|there', 'Two people use a simple map to ask for and confirm a route.'),
      unit('Sharing your needs', 'State a need, preference or difficulty and check that it was understood.', ['Asking for help', 'Needs and preferences', 'Explaining a difficulty', 'Confirming a request'], 'need|want|help|understand|do not understand|repeat|slow|tired|hungry|thirsty|hurt|emergency', 'A signer asks for help in a public place and confirms the response.'),
    ],
  },
  {
    title: 'Experienced Learner', summary: 'Describe situations and sustain longer everyday exchanges.',
    outcomes: ['Understand descriptions of people, objects and places.', 'Follow a transaction or appointment exchange.', 'Maintain a topic and repair a longer misunderstanding.'],
    assessment: 'Comprehend an everyday scenario and sustain a supported exchange with clarification and turn-taking.',
    units: [
      unit('Describing your world', 'Notice descriptions and spatial relationships in educator-selected examples.', ['Describing objects', 'Colors and comparisons', 'Feelings and experiences', 'Describing a place'], 'colors|size|shape|big|small|same|different|happy|sad|worried|location descriptions|depicting examples', 'A signer describes a room and an object for another signer to identify.'),
      unit('Everyday situations', 'Understand practical requests in shops, travel and appointments.', ['At a shop', 'Getting around', 'Making an appointment', 'Resolving a mix-up'], 'buy|sell|price|pay|change|transport|destination|appointment|wait|finished|numbers 21–100|money amounts', 'A two-person shop exchange includes a quantity, price and corrected misunderstanding.'),
      unit('Longer exchanges', 'Follow a sequence of turns and maintain a shared topic.', ['Keeping a topic', 'Following a sequence', 'Repairing a longer message', 'Conversation practice'], 'first|next|last|before|after|explain|clarify|agree|disagree|topic references', 'Two signers discuss a plan; one asks for clarification before they continue.'),
      unit('Making connections', 'Participate in invitations and social exchanges with cultural awareness.', ['Inviting someone', 'Accepting or declining', 'Celebrations in context', 'Joining a group conversation'], 'invite|join|can|cannot|busy|free|happy birthday|happy mothers day|happy fathers day|congratulations|communication preferences', 'Two people arrange a social visit and respond to an invitation.', ['happy-birthday', 'happy-parents-day']),
    ],
  },
  {
    title: 'Advanced Learner', summary: 'Work with ideas, narratives and varied real-world communication.',
    outcomes: ['Understand a viewpoint and ask about its reasons.', 'Follow a short narrative with time and reference shifts.', 'Reflect on course progress and identify what still needs educator feedback.'],
    assessment: 'Comprehend a new signed scenario and discuss a personal learning plan. Educator assessment is required for claims about production; course completion is not fluency certification.',
    units: [
      unit('Sharing ideas', 'Understand viewpoints, reasons and respectful differences.', ['Expressing a preference', 'Giving a reason', 'Comparing ideas', 'Discussing a choice'], 'think|opinion|prefer|because|reason|agree|disagree|compare|choice|explain', 'Two signers compare options and explain different preferences.'),
      unit('Stories and experiences', 'Follow events, people and perspective in a short signed narrative.', ['Setting the scene', 'Sequencing events', 'Following perspectives', 'Retelling an experience'], 'past experiences|time markers|sequence|people and places|perspective shifts|role shift examples|narrative reference', 'An educator tells a short personal or fictional story and supplies comprehension questions.'),
      unit('Real-world conversations', 'Use communication strategies across community, school and work contexts.', ['Community conversations', 'School and workplace exchanges', 'Access and communication needs', 'An unfamiliar situation'], 'meeting|request|access|communication support|interpreter request|appointment|workplace exchange|community event', 'Two signers negotiate an access need or schedule change; a healthcare scene receives specialist review.'),
      unit('Your next chapter', 'Review strengths, identify gaps and plan continued learning with the Deaf community.', ['Reviewing what you know', 'A new signer and a new context', 'Building a practice plan', 'Preparing your final conversation'], 'self introduction review|clarification strategies|narrative review|new signer comprehension|learning goals|feedback', 'A new signer presents an unfamiliar scenario followed by an educator-led conversation and feedback.'),
    ],
  },
];

export const curriculumLevels = curriculum.flatMap((stage, stageIndex) => stage.units.flatMap((u, withinStage) => {
  const unitIndex = stageIndex * 4 + withinStage;
  return [...u.lessons, withinStage === 3 ? `${stage.title}: stage assessment` : `${u.title}: checkpoint`].map((title, index) => {
    const id = unitIndex * 5 + index + 1;
    const checkpoint = index === 4;
    return {
      id, title, unit: unitIndex, stage: stageIndex, checkpoint, stageCheck: id % 20 === 0,
      published: id === 1, prerequisites: id > 1 ? [id - 1] : [],
      goal: id % 20 === 0 ? stage.assessment : u.goal,
      activity: checkpoint ? 'Review the unit’s context pictures and available clips. Note what you can recall and what you would like to ask an FSL educator.' : `Explore the pictures and available recordings for “${title}”. Notice the context, then replay any supplied clip at your own pace.`,
      materials: [...u.concepts], mediaIds: [...u.mediaIds], scene: u.scene,
    };
  });
}));
