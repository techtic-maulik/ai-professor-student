"use strict";
exports.__esModule = true;
exports.Breadcrumb = void 0;
var lucide_react_1 = require("lucide-react");
var link_1 = require("next/link");
function Breadcrumb(_a) {
    var items = _a.items, _b = _a.className, className = _b === void 0 ? "" : _b;
    return (React.createElement("nav", { className: "flex items-center space-x-2 text-sm text-gray-500 " + className }, items.map(function (item, index) { return (React.createElement("div", { key: index, className: "flex items-center" },
        index > 0 && React.createElement(lucide_react_1.ChevronRight, { className: "w-4 h-4 mx-2 flex-shrink-0" }),
        item.href && index < items.length - 1 ? (React.createElement(link_1["default"], { href: item.href, className: "flex items-center hover:text-gray-700 transition-colors max-w-[120px] sm:max-w-[150px] md:max-w-[200px]" },
            item.icon && React.createElement("span", { className: "mr-1 flex-shrink-0" }, item.icon),
            React.createElement("span", { className: "truncate" }, item.label))) : (React.createElement("span", { className: "text-gray-900 font-medium max-w-[120px] sm:max-w-[150px] md:max-w-[200px]" },
            item.icon && React.createElement("span", { className: "mr-1 flex-shrink-0" }, item.icon),
            React.createElement("span", { className: "truncate" }, item.label))))); })));
}
exports.Breadcrumb = Breadcrumb;
