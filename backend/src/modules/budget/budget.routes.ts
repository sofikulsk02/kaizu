import { Router } from "express";
import { BudgetController } from "./budget.controller";
import { asyncHandler } from "../../middlewares/asyncHandler";
import { authMiddleware } from "../../middlewares/auth";

const router = Router();

router.use(authMiddleware);

router.get("/", asyncHandler(BudgetController.getOverview));
router.put("/profile", asyncHandler(BudgetController.updateProfile));

router.post("/goals", asyncHandler(BudgetController.createGoal));
router.patch("/goals/:id", asyncHandler(BudgetController.updateGoal));
router.post("/goals/:id/contribute", asyncHandler(BudgetController.contributeGoal));
router.delete("/goals/:id", asyncHandler(BudgetController.deleteGoal));

router.post("/transactions", asyncHandler(BudgetController.createTransaction));
router.patch("/transactions/:id", asyncHandler(BudgetController.updateTransaction));
router.delete("/transactions/:id", asyncHandler(BudgetController.deleteTransaction));

router.post("/vaults/adjust", asyncHandler(BudgetController.adjustVault));
router.post("/vaults/transfer", asyncHandler(BudgetController.transferVault));
router.delete("/vaults/entries/:id", asyncHandler(BudgetController.deleteVaultEntry));

export default router;
