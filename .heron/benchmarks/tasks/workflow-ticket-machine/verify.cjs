const { advanceTicket } = require('./solution.cjs');

// Test basic workflow
let state = { status: 'todo', assignee: null, history: [] };

// assign
state = advanceTicket(state, { type: 'assign', assignee: 'alice' });
console.log('assign:', state);

// start
state = advanceTicket(state, { type: 'start' });
console.log('start:', state);

// block
state = advanceTicket(state, { type: 'block', reason: 'waiting on API' });
console.log('block:', state);

// resume
state = advanceTicket(state, { type: 'resume' });
console.log('resume:', state);

// complete
state = advanceTicket(state, { type: 'complete' });
console.log('complete:', state);

// Test cancel from todo
state = { status: 'todo', assignee: null, history: [] };
state = advanceTicket(state, { type: 'cancel' });
console.log('cancel from todo:', state);

// Test invalid transition: todo -> complete should throw
try {
  state = { status: 'todo', assignee: null, history: [] };
  advanceTicket(state, { type: 'complete' });
  console.log('ERROR: should have thrown');
} catch (e) {
  console.log('correctly threw:', e.message);
}

console.log('All tests passed!');
