# MyDocDay Mobile

MyDocDay is a mobile care management app that helps individuals and families organize appointments, medications, providers, care team information, and health related reminders in one place.

Built with Expo, React Native, and TypeScript, the app supports personal care as well as managing care details for family members.

## Features

- Secure account sign in and session management
- Personal and family member care profiles
- Appointment tracking, including provider, location, and follow up details
- Medication management and medication logs
- Providers and recurring visit schedules
- Health Actions and reminders for upcoming care needs
- Local notification scheduling for medications, appointments, and reminders
- Dashboard widget customization and ordering
- Optional application PIN lock
- Profile editing and account deletion flows
- Care scope switching between the account owner, individual family members, and everyone

## Tech Stack

- [Expo](https://expo.dev/)
- [React Native](https://reactnative.dev/)
- [Expo Router](https://docs.expo.dev/router/introduction/)
- TypeScript
- TanStack Query
- Expo Secure Store
- Expo Notifications
- React Native Gesture Handler
- React Native Reanimated

## Project Structure

```text
src/
├── api/            # Typed API clients for the MyDocDay backend
├── app/            # Expo Router routes and screen layouts
├── components/     # Reusable UI and feature specific components
├── config/         # Runtime configuration and feature flags
├── data/           # Static application data
├── hooks/          # Queries, mutations, and shared UI hooks
├── services/       # Native integrations, including notifications
├── store/          # Authentication, settings, app lock, and care scope state
├── theme/          # Shared colors, typography, form, and button styles
├── types/          # Shared TypeScript models
└── utils/          # Pure UI and domain utilities
