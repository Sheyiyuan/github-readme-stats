// @ts-check
import { request } from "../common/http.js";
import { CustomError, MissingParamError } from "../common/error.js";

/**
 * Fetch contribution calendar data from GitHub GraphQL API.
 *
 * @param {string} username GitHub username.
 * @returns {Promise<{totalContributions: number, weeks: Array}>}
 */
const fetchContributions = async (username) => {
  if (!username) {
    throw new MissingParamError(["username"]);
  }

  const query = `
    query($username: String!) {
      user(login: $username) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                contributionCount
                date
                color
              }
            }
          }
        }
      }
    }
  `;

  const variables = { username };

  const headers = {
    "Content-Type": "application/json",
    Authorization: `bearer ${process.env.PAT_1 || ""}`,
  };

  try {
    const res = await request(JSON.stringify({ query, variables }), headers);

    if (res.data?.errors?.length) {
      const firstError = res.data.errors[0];
      const errorMessage =
        res.data.errors
          .map((e) => e?.message)
          .filter(Boolean)
          .join("; ") || "Could not fetch contributions";
      throw new CustomError(
        errorMessage,
        firstError?.type === "NOT_FOUND"
          ? CustomError.USER_NOT_FOUND
          : CustomError.GRAPHQL_ERROR,
      );
    }

    const data = res.data?.data;
    if (!data || !data.user || !data.user.contributionsCollection) {
      throw new CustomError(
        "Could not fetch contributions",
        CustomError.USER_NOT_FOUND,
      );
    }
    return data.user.contributionsCollection.contributionCalendar;
  } catch (err) {
    if (err instanceof CustomError || err instanceof MissingParamError) {
      throw err;
    }
    const detail =
      err?.response?.data?.message || err?.message || "Unknown error";
    throw new CustomError(
      "Contributions fetch failed: " + detail,
      CustomError.GRAPHQL_ERROR,
    );
  }
};

export { fetchContributions };
