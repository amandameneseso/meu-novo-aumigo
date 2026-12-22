import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import {
  activityLevel,
  adoptionState,
  applicationData,
  applicationStatus,
  closedReason,
  notificationType,
  petGender,
  petSize,
  petType,
  preferences,
} from "./lib/validators";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    profileImage: v.optional(v.string()),
    bio: v.optional(v.string()),
    location: v.optional(v.string()),
    phone: v.optional(v.string()),
    preferences: v.optional(preferences),
    createdAt: v.number(),
    updatedAt: v.number(),
  }).index("by_clerkId", ["clerkId"]),

  pets: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    type: petType,
    breed: v.string(),
    age: v.number(),
    size: petSize,
    gender: petGender,
    description: v.string(),
    images: v.array(v.string()),
    isAvailable: v.boolean(),
    adoptionState: v.optional(adoptionState),
    activityLevel,
    goodWithKids: v.boolean(),
    goodWithPets: v.boolean(),
    isHouseTrained: v.boolean(),
    isCastrado: v.boolean(),
    medicalInfo: v.optional(v.string()),
    adoptionFee: v.optional(v.number()),
    location: v.string(),
    // nome + raça + tipo + descrição, para o search index (ver pets.js)
    searchText: v.optional(v.string()),
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_type", ["type"])
    .index("by_availability", ["isAvailable"])
    .index("by_availability_type", ["isAvailable", "type"])
    // filtro de cidade em "Adotar" (cidade no formato "Teresina - PI")
    .index("by_availability_location", ["isAvailable", "location"])
    .searchIndex("search_text", {
      searchField: "searchText",
      filterFields: [
        "isAvailable",
        "type",
        "size",
        "gender",
        "activityLevel",
        "location",
      ],
    }),

  adoptionApplications: defineTable({
    petId: v.id("pets"),
    applicantId: v.id("users"),
    ownerId: v.id("users"),
    status: applicationStatus,
    // motivo opcional escrito pelo doador ao rejeitar
    rejectionReason: v.optional(v.string()),
    closedReason: v.optional(closedReason),
    applicationData,
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_pet", ["petId"])
    .index("by_applicant", ["applicantId"])
    .index("by_owner", ["ownerId"]),

  // LEGADO: o chat foi removido do site. A tabela fica para preservar dados
  // antigos (e é limpa ao excluir a conta em users.deleteUser).
  messages: defineTable({
    applicationId: v.id("adoptionApplications"),
    senderId: v.id("users"),
    receiverId: v.id("users"),
    content: v.string(),
    createdAt: v.number(),
  })
    .index("by_application", ["applicationId"])
    .index("by_sender", ["senderId"])
    .index("by_receiver", ["receiverId"]),

  notifications: defineTable({
    userId: v.id("users"),
    type: notificationType,
    title: v.string(),
    message: v.string(),
    isRead: v.boolean(),
    relatedId: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_user", ["userId"])
    .index("by_read_status", ["userId", "isRead"])
    .index("by_related", ["relatedId"]),
});
