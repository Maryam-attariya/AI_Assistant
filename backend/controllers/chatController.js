
import mongoose from "mongoose";
import Conversation from "../models/Conversation.js";
import { GoogleGenAI } from "@google/genai";

const checkDB = (req, res) => {
  if (!req.app.locals.dbConnected) {
    res.status(503).json({
      success: false,
      message: "Database is currently unavailable."
    });
    return false;
  }

  return true;
};

// Get all conversations of logged-in user
export const getConversations = async (req, res, next) => {
  try {
    if (!checkDB(req, res)) return;

    const conversations = await Conversation.find({
      user: req.user._id
    })
      .select("title createdAt updatedAt")
      .sort({ updatedAt: -1 });

    res.json({
      success: true,
      conversations
    });
  } catch (error) {
    next(error);
  }
};

// Get one conversation
export const getConversation = async (req, res, next) => {
  try {
    if (!checkDB(req, res)) return;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const conversation = await Conversation.findOne({
      _id: req.params.id,
      user: req.user._id
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

// Send message
export const sendMessage = async (req, res, next) => {
  try {
    const { message, conversationId } = req.body;

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please enter a message."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        message: "Gemini API key is missing."
      });
    }

    if (!checkDB(req, res)) return;

    let conversation = null;

    if (conversationId) {
      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      conversation = await Conversation.findOne({
        _id: conversationId,
        user: req.user._id
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY
    });

    const response = await ai.interactions.create({
      model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
      input: message.trim()
    });

    const reply =
      response.output_text?.trim() ||
      "I couldn't generate a response.";

    if (!conversation) {
      conversation = new Conversation({
        user: req.user._id
      });
    }

    conversation.messages.push(
      { role: "user", text: message.trim() },
      { role: "assistant", text: reply }
    );

    if (conversation.messages.length === 2) {
      conversation.title = message.trim().slice(0, 45);
    }

    await conversation.save();

    res.json({
      success: true,
      reply,
      conversationId: conversation._id
    });
  } catch (error) {
    next(error);
  }
};

// Rename conversation
export const renameConversation = async (req, res, next) => {
  try {
    if (!checkDB(req, res)) return;

    const { title } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title is required."
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const conversation = await Conversation.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user._id
      },
      {
        title: title.trim().slice(0, 60)
      },
      { new: true, runValidators: true }
    );

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    res.json({
      success: true,
      conversation
    });
  } catch (error) {
    next(error);
  }
};

// Delete conversation
export const deleteConversation = async (req, res, next) => {
  try {
    if (!checkDB(req, res)) return;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const conversation = await Conversation.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    res.json({
      success: true,
      message: "Conversation deleted successfully."
    });
  } catch (error) {
    next(error);
  }
};
