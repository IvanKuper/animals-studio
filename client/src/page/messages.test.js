import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { MemoryRouter, Route } from "react-router-dom";
import { toast } from "react-toastify";
import AllAnimalsPage from "./AllAnimals.page";
import ForgetPasswordPage from "./ForgetPassword.page";
import HomePage from "./Home.page";
import ResetPasswordPage from "./ResetPassword.page";

jest.mock("axios");
jest.mock("react-toastify", () => ({ toast: { info: jest.fn(), error: jest.fn() } }));

const submit = () => userEvent.click(screen.getByRole("button", { name: "Submit" }));
const reset = () =>
  render(
    <MemoryRouter initialEntries={["/resetpassword/abc"]}>
      <Route path="/resetpassword/:token" component={ResetPasswordPage} />
    </MemoryRouter>
  );

beforeEach(() => jest.clearAllMocks());

test("gallery pictures come from the API server, not from the page's own address", async () => {
  axios.defaults = { baseURL: "http://localhost:8000/api" };
  axios.get.mockResolvedValue({ data: [{ _id: "1", name: "Rex", img: "uploads/rex.png" }] });
  render(<AllAnimalsPage />);
  expect(await screen.findByAltText("Rex")).toHaveAttribute("src", "http://localhost:8000/uploads/rex.png");
});

test("a bad reset link says so", async () => {
  axios.post.mockRejectedValue({ response: { data: { error: { name: "JsonWebTokenError" } } } });
  reset();
  submit();
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/invalid or expired/)));
});

test.each([["no answer", new Error("Network Error")], ["too many tries", { response: { status: 429, data: "Too many requests" } }]])(
  "%s does not blame the reset link",
  async (_, err) => {
    axios.post.mockRejectedValue(err);
    reset();
    submit();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringMatching(/try again later/)));
  }
);

test("a new password that is too short says so", async () => {
  axios.post.mockRejectedValue({ response: { data: { error: { details: [{ message: "too short" }] } } } });
  reset();
  submit();
  await waitFor(() => expect(toast.error).toHaveBeenCalledWith("too short"));
});

test("a failed reset request does not tell the visitor to check the email", async () => {
  axios.post.mockRejectedValue(new Error("down"));
  render(<ForgetPasswordPage />);
  submit();
  await waitFor(() => expect(toast.error).toHaveBeenCalled());
  expect(toast.info).not.toHaveBeenCalled();
});

test("Upload Animal opens the form that adds an animal", () => {
  render(<MemoryRouter><HomePage /></MemoryRouter>);
  expect(screen.getByText("Upload Animal")).toHaveAttribute("href", "/newanimal");
});
