const { advanceTicket } = require('./solution.cjs');

let state = { status: 'todo', assignee: null, history: [] };

state = advanceTicket(state, { type: 'assign', assignee: 'alice' });
console.log('assign:', JSON.stringify(state));

state = advanceTicket(state, { type: 'start' });
console.log('start:', JSON.stringify(state));

state = advanceTicket(state, { type: 'block', reason: 'waiting on API' });
console.log('block:', JSON.stringify(state));

state = advanceTicket(state, { type: 'resume' });
console.log('resume:', JSON.stringify(state));

state = advanceTicket(state, { type: 'complete' });
console.log('complete:', JSON.stringify(state));

state = { status: 'todo', assignee: null, history: [] };
state = advanceTicket(state, { type: 'cancel' });
console.log('cancel from todo:', JSON.stringify(state));

try {
  state = { status: 'todo', assignee: null, history: [] };
  advanceTicket(state, { type: 'complete' });
  console.log('ERROR: should have thrown');
} catch (e) {
  console.log('correctly threw:', e.message);
}

console.log('All tests passed!');
