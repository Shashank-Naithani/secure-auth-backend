import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import envConfig from "./envConfig.js";

// ✅ Configure Passport Google OAuth strategy
export const configureGooglePassport = () => {
  passport.use(
    new GoogleStrategy(
      {
        clientID: envConfig.GOOGLE_CLIENT_ID,
        clientSecret: envConfig.GOOGLE_CLIENT_SECRET,
        callbackURL: envConfig.GOOGLE_CALLBACK_URL,
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Just pass Google profile to controller for processing
          return done(null, profile);
        } catch (error) {
          return done(error, null);
        }
      }
    )
  );
};
