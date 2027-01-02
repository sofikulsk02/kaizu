import { Router } from "express";
import { BucketListController } from "./bucketList.controller";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { authMiddleware } from "../../middlewares/auth";

const router = Router();

router.use(authMiddleware);

router.get("/book-tags", asyncHandler(BucketListController.getBookTags));
router.post("/book-tags", asyncHandler(BucketListController.createBookTag));

router.get("/", asyncHandler(BucketListController.list));
router.post("/", asyncHandler(BucketListController.create));
router.patch("/:id", asyncHandler(BucketListController.update));
router.delete("/:id", asyncHandler(BucketListController.remove));
router.post("/:id/comments", asyncHandler(BucketListController.addComment));
router.delete("/:id/comments/:commentId", asyncHandler(BucketListController.deleteComment));

export default router;
