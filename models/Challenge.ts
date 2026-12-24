import mongoose from 'mongoose';

const ChallengeSchema = new mongoose.Schema(
    {
        challengeCode: {
            type: String,
            required: true,
        },
        completions: {
            type: Number,
            required: true,
            default: 1,
        },
        legacyCompletions: {
            type: Number,
            required: true,
            default: 0,
        },
    },
    {
        versionKey: false,
        timestamps: true,
    }
);

const Challenge = mongoose.models?.Challenge || mongoose.model('Challenge', ChallengeSchema);

export default Challenge;