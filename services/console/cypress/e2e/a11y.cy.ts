// axe on every console page with real data, in both themes, and on the dialogs that hold forms.
// Fails on serious or critical violations; each one is listed in the terminal.
const A11Y_HOOK = "http://127.0.0.1:9/hooks/a11y";

const PAGES = ["/", "/endpoints", "/deliveries", "/event-types", "/subscriptions", "/api-keys", "/users"];

function visitIn(theme: "light" | "dark", path: string) {
  cy.visit(path, {
    onBeforeLoad(win) {
      win.localStorage.setItem("theme", theme);
    },
  });
  cy.get("html").should(theme === "dark" ? "have.class" : "not.have.class", "dark");
  cy.get("main h1, h1").should("be.visible");
}

describe("accessibility", () => {
  it("the sign-in page has no serious violations in either theme", () => {
    for (const theme of ["light", "dark"] as const) {
      visitIn(theme, "/login");
      cy.checkPage(`login (${theme})`);
    }
  });

  it("every signed-in page has no serious violations in either theme", () => {
    cy.task("tenant").then((t) => {
      const { email, password } = t as { email: string; password: string };
      cy.signIn(email, password);
    });
    // Rows on the pages that list things: an endpoint, a delivery, an event type.
    cy.visit("/endpoints");
    cy.contains("button", "Add endpoint").click();
    cy.findLabel("URL").type(A11Y_HOOK);
    cy.get('[role="dialog"]').contains("button", "Add endpoint").click();
    cy.get('[role="dialog"]').find("code").should("be.visible");
    cy.checkPage("new endpoint secret dialog");
    cy.contains("button", "I have saved it").click();
    cy.contains("button", "Send test").click();
    cy.contains("Test event sent").should("be.visible");
    cy.visit("/event-types");
    cy.findLabel("New event type").type("order.paid");
    cy.contains("button", /^Add$/).click();
    cy.contains("td", "order.paid").should("be.visible");

    for (const theme of ["light", "dark"] as const) {
      for (const path of PAGES) {
        visitIn(theme, path);
        cy.checkPage(`${path} (${theme})`);
      }
      visitIn(theme, "/deliveries");
      cy.get('a[href^="/deliveries/"]').first().click();
      cy.contains("h1", "Delivery").should("be.visible");
      cy.checkPage(`delivery detail (${theme})`);
    }

    visitIn("light", "/api-keys");
    cy.contains("button", "Create key").click();
    cy.get('[role="dialog"]').should("be.visible");
    cy.checkPage("create key dialog");
  });
});
