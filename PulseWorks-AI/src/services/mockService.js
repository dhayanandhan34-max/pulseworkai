import { db, mockApi } from "./http";

// Is our own backend (and its database) alive? Used by the System Banner.
export const pingApi = () => db.get("/health").then((r) => r.data);

// Demo people from the free mock API.
export const getUsers = () => mockApi.get("/users").then((r) => r.data);

// The demo server sends its to-do titles in nonsense Latin text, so we show
// clear English titles instead. The done / not done flag still comes from the server.
const PLAIN_TITLES = [
  "Send the monthly report to the manager", "Order new office stationery", "Call the client about the invoice",
  "Update the staff attendance sheet", "Book the meeting room for Monday", "Reply to customer emails",
  "Pay the electricity bill", "Back up the shared files", "Interview the new designer",
  "Check stock in the store room", "Print the training material", "Renew the software licence",
  "Clean up the shared drive", "Plan the team lunch", "Review next week's schedule",
];
export const getTodos = () =>
  mockApi.get("/todos", { params: { _limit: 15 } }).then((r) =>
    r.data.map((t, i) => ({ ...t, title: PLAIN_TITLES[i] ?? `Office task ${i + 1}` }))
  );
