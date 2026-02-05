import Conversation  from "../models/conversation.model";

async function createConversation(req, res) {
   const { participants, convType, groupName } = req.body || {};
   const creatorId = req.user._id;

   if(!participants || participants.length < 1) {
      return res.status(400).json({
         success: false,
         message: "At least one participant is required to create a conversation."
      });
   }

   if(convType && !['private', 'group'].includes(convType)) {
      return res.status(400).json({
         success: false,
         message: "Invalid conversation type. Must be 'private' or 'group'."
      });
   }

   if(convType === 'private' && participants.length !== 1) {
      return res.status(400).json({
         success: false,
         message: "Private conversations must have exactly one participant."
      });
   }

   const newConversation = await new Conversation({
      creator:  creatorId,
      participants,
      convType: convType || 'private',
      groupName: convType === 'group' ? groupName : null
   }).save();

    res.status(201).json({
      success: true,
      message: "Conversation created successfully.",
      conversation: newConversation
   });
}

async function getUserConversations(req, res) {
    const userId = req.user._id;
    await Conversation.find({ participants: userId }).select('-__v').populate('participants', 'name email avatar')

    .then(conversations => {
      if(conversations.length === 0) {

         return res.status(200).json({
            success: true,
            conversations: []
         });
      }
      const filteredConversations = conversations.map(conv => {

         const lastMessage = conv.messages[conv.messages.length - 1];
         conv.updatedAt = lastMessage ? lastMessage.last_Updated : conv.updatedAt;

         if(conv.convType === 'private') {
            const otherParticipant = conv.participants[0]._id.toString() === userId.toString() ? conv.participants[1] : conv.participants[0];
            return {
               _id: conv._id,
               convType: conv.convType,
               groupName: null,
               participant: otherParticipant,
               updatedAt: conv.updatedAt,
               lastMessage: lastMessage ? lastMessage.text : null
            };
         }
            return {
               _id: conv._id,
               convType: conv.convType,
               groupName: conv.groupName,
               updatedAt: conv.updatedAt,
               lastMessage: lastMessage ? lastMessage.text : null
            };
         }
      )
      filteredConversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
        res.status(200).json({
            success: true,
            conversations: filteredConversations
        });
    })
    .catch(err => {
      console.log(err)
        res.status(500).json({
            success: false,
            message: "Failed to retrieve conversations.",
        });
    });
    
}

async function getConversationById(req, res) {
   const { id } = req.params;
   const userId = req.user._id;

   await Conversation.findOne({ _id: id, participants: userId }).select('-__v').populate('participants', 'name email avatar')
   .then(conversation => {
      if(!conversation) {

         return res.status(404).json({
            success: false,
            message: "Conversation not found or you do not have access."
         });

      }
      if(conversation.convType === 'private') {
         const otherParticipant = conversation.participants[0]._id.toString() === userId.toString() ? conversation.participants[1] : conversation.participants[0];

         return res.status(200).json({
            success: true,
            conversation: {
               _id: conversation._id,
               convType: conversation.convType,
               groupName: null,
               participant: otherParticipant,
               messages: conversation.messages
            }
         });   
      }else if(conversation.convType === 'group') {

         return res.status(200).json({
            success: true,
            conversation: {
               _id: conversation._id,
               convType: conversation.convType,
               groupName: conversation.groupName,
               messages: conversation.messages
            }
         });   
      }
   })
   .catch(err => {
      console.log(err)
      
      res.status(500).json({
         success: false,
         message: "Failed to retrieve conversation.",
      });
   });
}

async function sendMessage(req, res) {
   const { conversationId } = req.params || {};
   const { text } = req.body || {};
   const userId = req.user._id;

   if(!text || !conversationId) {
      return res.status(400).json({
         success: false,
         message: "Message text and conversation ID are required."
      });
   }

   await Conversation.findOne({ _id: conversationId, participants: userId })
   .then(async conversation => {
      
      if(!conversation) {
         return res.status(404).json({
            success: false,
            message: "Conversation not found or you do not have access."
         });
      }
      const newMessage = {
         text,
         sender: userId,
         last_Updated: new Date()
      };
      conversation.messages.push(newMessage);
      conversation.updatedAt = new Date();
      await conversation.save();

      global.io.to(conversationId).on('new-message', {
         conversationId,
         message: newMessage
      });

      res.status(200).json({
         success: true,
         message: "Message sent successfully.",
         conversation
      });
   })
   .catch(err => {

      console.log(err)
      res.status(500).json({
         success: false,
         message: "Failed to send message.",
      });
   });

}

async function updateMessage(req, res) {
   const { conversationId, messageId } = req.params || {};
   const { text } = req.body || {};
   const userId = req.user._id;
   
   if(!text || !conversationId || !messageId) {
      return res.status(400).json({
         success: false,
         message: "Message text, conversation ID and message ID are required."
      });
   }

   await Conversation.findOne({ _id: conversationId, participants: userId })
   .then(async conversation => {

      if(!conversation) {
         return res.status(404).json({
            success: false,
            message: "Conversation not found or you do not have access."
         });
      }
      const message = conversation.messages.id(messageId);

      if(!message) {
         return res.status(404).json({
            success: false,
            message: "Message not found."
         });
      }
      if(message.sender.toString() !== userId.toString()) {

         return res.status(403).json({
            success: false,
            message: "You can only edit your own messages."
         });
         
      }
      message.text = text;
      message.last_Updated = new Date();
      conversation.updatedAt = new Date();

      await conversation.save();
      res.status(200).json({
         success: true,
         message: "Message updated successfully.",
         conversation
      });
   })
   .catch(err => {

      console.log(err)

      res.status(500).json({
         success: false,
         message: "Failed to update message.",
      });
   });
}

async function deleteMessage(req, res) {
   const { conversationId, messageId } = req.params || {};

   const userId = req.user._id;

   if(!conversationId || !messageId) {
      return res.status(400).json({
         success: false,
         message: "Conversation ID and message ID are required."
      });
   }
   await Conversation.findOne({ _id: conversationId, participants: userId })
   .then(async conversation => {

      if(!conversation) {
         return res.status(404).json({
            success: false,
            message: "Conversation not found or you do not have access."
         });
      }
      const message = conversation.messages.id(messageId);

      if(!message) {
         return res.status(404).json({
            success: false,
            message: "Message not found."
         });
      }

      if(message.sender.toString() !== userId.toString()) {
         return res.status(403).json({
            success: false,
            message: "You can only delete your own messages."
         });
      }
      message.remove();
      conversation.updatedAt = new Date();
      await conversation.save();

      res.status(200).json({
         success: true,
         message: "Message deleted successfully.",
         conversation
      });
   })
   .catch(err => {
      console.log(err)

      res.status(500).json({
         success: false,
         message: "Failed to delete message.",
      });
   });
}

export {
   createConversation,
   getUserConversations,
   getConversationById,
   sendMessage,
   updateMessage,
   deleteMessage
};